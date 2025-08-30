import configparser
import json
import logging
import re
import subprocess
import time
from collections import defaultdict
import requests
import pywifi
import pyshark

# Logging Configuration
logger = logging.getLogger()
logger.setLevel(logging.INFO)
if logger.hasHandlers():
    logger.handlers.clear()
handler = logging.StreamHandler()
formatter = logging.Formatter('%(asctime)s - %(levelname)s - %(message)s')
handler.setFormatter(formatter)
logger.addHandler(handler)

# Helper Functions
def freq_to_channel(freq_khz):
    try:
        freq_mhz = int(freq_khz) / 1000
        if 2412 <= freq_mhz <= 2484: return int((freq_mhz - 2412) / 5) + 1
        elif 5180 <= freq_mhz <= 5885: return int((freq_mhz - 5180) / 5) + 36
        return 0
    except: return 0

def freq_to_band(freq_khz):
    """Converts a frequency in KHz to a Wi-Fi band string."""
    try:
        freq_mhz = int(freq_khz) / 1000
        if 2412 <= freq_mhz <= 2484:
            return "2.4GHz"
        elif 5180 <= freq_mhz <= 5885:
            return "5GHz"
        return "Unknown"
    except:
        return "Unknown"

def get_wifi_link_speed():
    """Gets the theoretical link speed from netsh."""
    try:
        output = subprocess.check_output("netsh wlan show interfaces", shell=True, text=True, stderr=subprocess.DEVNULL)
        match = re.search(r"Receive rate.*?:\s*([\d.]+)", output)
        if match:
            return float(match.group(1))
    except Exception as e:
        logger.warning(f"Failed to read link speed: {e}")
    return 100

# Data Collection Function Implementations
def get_wifi_metrics(wifi_interface):
    logger.info("Collecting Wi-Fi metrics...")
    try:
        current_ssid, snr_db = None, 0
        try:
            cmd_output = subprocess.check_output(f'netsh wlan show interfaces name="{wifi_interface.name()}"', shell=True, stderr=subprocess.DEVNULL).decode('cp850')
            ssid_line = re.search(r"SSID\s+:\s+(.+)", cmd_output)
            if ssid_line: current_ssid = ssid_line.group(1).strip()
            signal_line = re.search(r"Signal\s+:\s+(\d+)%", cmd_output)
            if signal_line: snr_db = int(signal_line.group(1)) / 2
        except Exception:
            return {"signal_strength_dbm": -100, "snr_db": 0, "channel_density_percent": 0.0, "band": "Unknown"}
        if not current_ssid: return {"signal_strength_dbm": -100, "snr_db": 0, "channel_density_percent": 0.0, "band": "Unknown"}

        wifi_interface.scan()
        time.sleep(2)
        scan_results = wifi_interface.scan_results()
        current_profile = next((p for p in scan_results if p.ssid == current_ssid), None)

        current_band = "Unknown"
        if current_profile:
            current_band = freq_to_band(current_profile.freq)
        else:
            return {"signal_strength_dbm": -100, "snr_db": snr_db, "channel_density_percent": 0.0, "band": current_band}

        signal_strength_dbm = current_profile.signal
        
        channel_ap_count = defaultdict(int)
        for net in scan_results:
            channel_ap_count[freq_to_channel(net.freq)] += 1
        total_aps = len(scan_results)
        current_channel = freq_to_channel(current_profile.freq)
        channel_density_percent = (channel_ap_count[current_channel] / total_aps) * 100 if total_aps > 0 else 0
        
        return {
            "signal_strength_dbm": signal_strength_dbm, 
            "snr_db": snr_db, 
            "channel_density_percent": round(channel_density_percent, 2),
            "band": current_band
        }
    except Exception as e:
        logger.error(f"Error in get_wifi_metrics: {e}", exc_info=True)
        return {"signal_strength_dbm": -100, "snr_db": 0, "channel_density_percent": 0.0, "band": "Unknown"}

def get_iperf_metrics(iperf_path, server, port, bandwidth):
    logger.info(f"Running iPerf3 test against {server}:{port}...")
    command = [iperf_path, '-c', server, '-p', str(port), '-u', '-b', bandwidth, '-t', '2', '-J']
    requested_bw_mbps = float(bandwidth.strip('M'))
    try:
        result = subprocess.run(command, capture_output=True, text=True, timeout=10, shell=False, check=False)
        json_output = json.loads(result.stdout)
        if 'error' in json_output:
            logger.warning(f"iPerf3 server error: {json_output['error']}")
            return {"throughput_mbps": 0.0, "jitter_ms": 0.0, "packet_loss_percent": 100.0, "bandwidth_utilization_percent": 0.0, "requested_bandwidth_mbps": requested_bw_mbps}
        
        summary = json_output.get('end', {}).get('sum_received', {})
        throughput_mbps = summary.get('bits_per_second', 0) / 1_000_000
        
        link_speed = get_wifi_link_speed()
        bandwidth_utilization = (throughput_mbps / link_speed) * 100 if link_speed > 0 else 0
        
        return {
            "throughput_mbps": round(throughput_mbps, 2),
            "jitter_ms": round(summary.get('jitter_ms', 0), 2),
            "packet_loss_percent": round(summary.get('lost_percent', 100), 2),
            "bandwidth_utilization_percent": round(bandwidth_utilization, 2),
            "requested_bandwidth_mbps": requested_bw_mbps
        }
    except Exception as e:
        logger.error(f"Error in get_iperf_metrics: {e}", exc_info=True)
        return {"throughput_mbps": -1.0, "jitter_ms": -1.0, "packet_loss_percent": -1.0, "bandwidth_utilization_percent": -1.0, "requested_bandwidth_mbps": requested_bw_mbps}

def get_capture_metrics(interface_name, tshark_path):
    logger.info(f"Starting packet capture on interface '{interface_name}'...")
    retransmissions, total_tcp_packets, latencies, inter_packet_arrivals = 0, 0, [], []
    last_pkt_time = None
    try:
        capture = pyshark.LiveCapture(interface=interface_name, tshark_path=tshark_path, display_filter="tcp")
        for packet in capture.sniff_continuously(packet_count=50):
            total_tcp_packets += 1
            if 'analysis_retransmission' in packet.tcp.field_names:
                retransmissions += 1
            if 'analysis_ack_rtt' in packet.tcp.field_names:
                latencies.append(float(packet.tcp.analysis_ack_rtt) * 1000)
            
            pkt_time = float(packet.sniff_timestamp)
            if last_pkt_time is not None:
                inter_packet_arrivals.append((pkt_time - last_pkt_time) * 1000)
            last_pkt_time = pkt_time
        capture.close()
        
        avg_latency = sum(latencies) / len(latencies) if latencies else 0
        avg_ipa = sum(inter_packet_arrivals) / len(inter_packet_arrivals) if inter_packet_arrivals else 0
        retransmission_rate = (retransmissions / total_tcp_packets) * 100 if total_tcp_packets > 0 else 0
        
        return {
            "retransmission_rate_percent": round(retransmission_rate, 2),
            "latency_ms": round(avg_latency, 2),
            "inter_packet_arrival_ms": round(avg_ipa, 2)
        }
    except Exception as e:
        logger.error(f"An error occurred during packet capture: {e}", exc_info=True)
        return {"retransmission_rate_percent": -1.0, "latency_ms": -1.0, "inter_packet_arrival_ms": -1.0}
    
def login_and_get_token(base_url, username, password):
    login_url = f"{base_url}/Auth/login"
    try:
        register_url = f"{base_url}/Auth/register"
        register_payload = {"username": username, "email": f"{username}@example.com", "password": password}
        requests.post(register_url, json=register_payload, timeout=5, verify=False)

        login_payload = {"username": username, "password": password}
        response = requests.post(login_url, json=login_payload, timeout=5, verify=False)
        response.raise_for_status()
        token = response.json()["token"]
        logger.info("Successfully logged in and retrieved auth token.")
        return token
    except Exception as e:
        logger.error(f"Fatal error during authentication: {e}")
        return None

def main():
    logger.info("--- Starting WiFixiFi Agent ---")
    config = configparser.ConfigParser()
    config.read('config.ini')
    
    api_base_url = config['API']['base_url']
    username = config['API']['username']
    password = config['API']['password']

    interval = int(config['AGENT']['collection_interval_seconds'])
    iperf_path = config['AGENT']['iperf_path']
    iperf_server = config['AGENT']['iperf_server']
    iperf_port = int(config['AGENT']['iperf_port'])
    iperf_bandwidth = config['AGENT']['iperf_bandwidth']
    tshark_path = config['tshark']['tshark_path']
    capture_interface = config['AGENT']['capture_interface_name']
    
    logger.info("Configuration loaded successfully.")

    token = login_and_get_token(api_base_url, username, password)
    if not token:
        logger.error("Could not authenticate. Exiting agent.")
        return
    auth_headers = {"Authorization": f"Bearer {token}"}

    iface = None
    try:
        wifi = pywifi.PyWiFi()
        iface = wifi.interfaces()[0]
        logger.info(f"Successfully initialized pywifi on: {iface.name()}")
    except Exception as e:
        logger.error(f"Could not initialize Wi-Fi interface: {e}", exc_info=True)
        return

    logger.info("--- Starting main collection loop ---")
    while True:
        try:
            wifi_data = get_wifi_metrics(iface)
            iperf_data = get_iperf_metrics(iperf_path, iperf_server, iperf_port, iperf_bandwidth)
            capture_data = get_capture_metrics(capture_interface, tshark_path)
            
            payload = {
                "timestamp": time.time(),
                **wifi_data,
                **iperf_data,
                **capture_data
            }
            logger.info(f"Collected payload: {json.dumps(payload, indent=2)}")
            
            try:
                ingest_url = f"{api_base_url}/Data/ingest"
                logger.info(f"Sending data to {ingest_url}...")
                response = requests.post(ingest_url, json=payload, headers=auth_headers, timeout=10, verify=False)
                logger.info(f"Data sent. Server responded with: {response.status_code}")
            except requests.exceptions.RequestException as e:
                logger.error(f"Could not send data to backend. Is it running? Error: {e}")

        except Exception as e:
            logger.error(f"An unexpected error in the main loop: {e}", exc_info=True)
        
        logger.info(f"Waiting for {interval} seconds before next collection.")
        time.sleep(interval)

if __name__ == "__main__":
    main()