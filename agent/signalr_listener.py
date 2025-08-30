import json
import asyncio
import logging
import requests
from signalrcore.hub_connection_builder import HubConnectionBuilder

# --- Configuration ---
API_BASE_URL = "https://localhost:7116" # Must match your C# backend URL
USER = "raul" # Use the same username as in your agent's config.ini
PASSWORD = "raul123!" # Use the same password as in your agent's config.ini

# --- Setup Logging ---
logging.basicConfig(level=logging.INFO, format='%(asctime)s - LISTENER - %(levelname)s - %(message)s')

def get_auth_token():
    """Logs in to the API and returns the JWT."""
    try:
        requests.packages.urllib3.disable_warnings()
        
        login_payload = {"username": USER, "password": PASSWORD}
        response = requests.post(f"{API_BASE_URL}/api/auth/login", json=login_payload, verify=False)
        response.raise_for_status()
        return response.json()["token"]
    except Exception as e:
        logging.error(f"Listener failed to get auth token: {e}")
        return None

async def main():
    token = get_auth_token()
    if not token:
        logging.error("Could not authenticate listener. Exiting.")
        return
        
    logging.info("--- Successfully logged in. Token received. ---")

    def token_factory():
        return token

    hub_connection = HubConnectionBuilder()\
        .with_url(
            f"{API_BASE_URL}/diagnosticsHub",
            options={
                "access_token_factory": token_factory,
                "verify_ssl": False
            })\
        .with_automatic_reconnect({"type": "interval", "intervals": [1, 3, 5, 10]}).build()

    hub_connection.on("ReceiveKpiUpdate", lambda data: logging.info(f"[KPI Received] -> {json.dumps(data[0])}"))
    hub_connection.on("ReceiveDiagnosisAlert", lambda data: logging.info(f"\n\n🚨 [FAULT ALERT!] 🚨\n{json.dumps(data[0], indent=2)}\n"))

    try:
        # === CORRECTED: start() is no longer an async method ===
        hub_connection.start()
        logging.info("--- SignalR Listener connected. Waiting for messages... ---")
        
        # We still use asyncio.sleep to keep the script running asynchronously
        while True:
            await asyncio.sleep(1)
            
    except Exception as e:
        logging.error(f"An error occurred in listener: {e}")
    finally:
        # === CORRECTED: stop() is also no longer async, and we call it directly ===
        logging.info("--- Shutting down listener connection. ---")
        hub_connection.stop()


if __name__ == "__main__":
    asyncio.run(main())