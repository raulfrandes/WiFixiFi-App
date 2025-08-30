import logging
import json
from flask import Flask, request, jsonify
import numpy as np
import pandas as pd
import joblib
import tensorflow as tf
import torch
import torch.nn.functional as F
import lightgbm as lgb
from collections import deque
import itertools
from torch_geometric.data import Data, DataLoader
from torch_geometric.nn import GCNConv
import lime
import lime.lime_tabular
import shap

# Basic Configuration & Constants
logging.basicConfig(level=logging.INFO, format='%(asctime)s - AI_ENGINE - %(levelname)s - %(message)s')
SEQUENCE_LENGTH = 24
DATA_HISTORY = {}
KEY_MAPPING = {
    "throughput_mbps": "Throughput", "jitter_ms": "Jitter", "packet_loss_percent": "Packet Loss",
    "requested_bandwidth_mbps": "Requested Bandwidth", "bandwidth_utilization_percent": "Bandwidth Utilization",
    "signal_strength_dbm": "Signal Strength", "snr_db": "SNR", "channel_density_percent": "Channel Density",
    "retransmission_rate_percent": "Retransmissions Rate", "latency_ms": "Latency",
    "inter_packet_arrival_ms": "Inter-Packet Arrival Time"
}
CANDIDATE_ACTIONS = {
    'degrade': ['Move_Closer_To_Router', 'Remove_Obstacles', 'Change_WiFi_Channel'],
    'interfere': ['Change_WiFi_Channel', 'Adjust_Channel_Width', 'Investigate_Non-WiFi_Interference'],
    'bottleneck': ['Reduce_Network_Load', 'Update_Firmware', 'use_wired_connection'],
    'loss': ['Restart_Router', 'Move_Closer_To_Router', 'Update_Firmware'],
    'latency': ['Reduce_Network_Load', 'Restart_Router', 'use_wired_connection'],
    'congestion': ['Reduce_Network_Load', 'Change_WiFi_Channel'],
    'overlap': ['Change_WiFi_Channel', 'Adjust_Channel_Width']
}
class TemporalRCA_GCN(torch.nn.Module):
    def __init__(self, input_features, lstm_hidden_size, gcn_hidden_size, num_kpi_nodes):
        super(TemporalRCA_GCN, self).__init__()
        self.lstm = torch.nn.LSTM(input_size=input_features, hidden_size=lstm_hidden_size, batch_first=True)
        self.conv1 = GCNConv(lstm_hidden_size, gcn_hidden_size)
        self.conv2 = GCNConv(gcn_hidden_size, gcn_hidden_size * 2)
        self.output_layer = torch.nn.Linear(gcn_hidden_size * 2, 1)
        self.num_kpi_nodes = num_kpi_nodes
    def forward(self, data):
        x, edge_index = data.x, data.edge_index
        _, (h_n, _) = self.lstm(x)
        x = h_n.squeeze(0)
        x = F.relu(self.conv1(x, edge_index))
        x = F.dropout(x, p=0.5, training=self.training)
        x = F.relu(self.conv2(x, edge_index))
        node_scores = self.output_layer(x).squeeze(-1)
        kpi_node_scores = node_scores[:self.num_kpi_nodes]
        return kpi_node_scores.unsqueeze(0)
    
MODELS = {}
MODEL_PATHS = {
    "fault_detector": 'models/fault_detection_model.keras', "scaler": 'models/min_max_scaler.pkl',
    "fault_mapping": 'models/fault_mapping.json', "rca_gnn": 'models/rca_gnn_model.pt',
    "edge_determiner": 'models/edge_determination_model.joblib', "self_healing": 'models/self_healing_model.joblib',
    "kpi_means": 'models/kpi_means.json', "kpi_stds": 'models/kpi_stds.json',
    "shap_background": 'models/shap_background_summary.npy'
}
ALL_FEATURES, GNN_KPI_NODES, FAULT_NODES, ALL_GNN_NODES, GNN_NODE_TO_IDX = [], [], [], {}, {}
LIME_EXPLAINER = None

def load_models():
    global ALL_FEATURES, GNN_KPI_NODES, FAULT_NODES, ALL_GNN_NODES, GNN_NODE_TO_IDX, LIME_EXPLAINER
    logging.info("Loading models and artifacts into memory...")
    try:
        MODELS["scaler"] = joblib.load(MODEL_PATHS["scaler"])
        ALL_FEATURES = MODELS["scaler"].feature_names_in_.tolist()

        gnn_kpis_to_drop = ['Requested Bandwidth', 'Inter-Packet Arrival Time']
        GNN_KPI_NODES = [kpi for kpi in ALL_FEATURES if kpi not in gnn_kpis_to_drop]

        with open(MODEL_PATHS["fault_mapping"], 'r') as f:
            original_mapping = json.load(f)
            MODELS["fault_mapping"] = {v: k for k, v in original_mapping.items()}
            FAULT_NODES = [fault for fault in original_mapping.keys() if fault != 'normal']

        ALL_GNN_NODES = GNN_KPI_NODES + FAULT_NODES
        GNN_NODE_TO_IDX = {name: i for i, name in enumerate(ALL_GNN_NODES)}

        with open(MODEL_PATHS["kpi_means"], 'r') as f: MODELS["kpi_means"] = json.load(f)
        with open(MODEL_PATHS["kpi_stds"], 'r') as f: MODELS["kpi_stds"] = json.load(f)
        MODELS["fault_detector"] = tf.keras.models.load_model(MODEL_PATHS["fault_detector"])
        MODELS["edge_determiner"] = joblib.load(MODEL_PATHS["edge_determiner"])
        MODELS["self_healing"] = joblib.load(MODEL_PATHS["self_healing"])
        rca_model_instance = TemporalRCA_GCN(input_features=3, lstm_hidden_size=32, gcn_hidden_size=64, num_kpi_nodes=len(GNN_KPI_NODES))
        rca_model_instance.load_state_dict(torch.load(MODEL_PATHS["rca_gnn"]))
        rca_model_instance.eval()
        MODELS["rca_gnn"] = rca_model_instance
        MODELS["shap_background"] = np.load(MODEL_PATHS["shap_background"])

        lime_feature_names = [f"{kpi}_t-{t}" for t in range(SEQUENCE_LENGTH) for kpi in ALL_FEATURES]
        LIME_EXPLAINER = lime.lime_tabular.LimeTabularExplainer(
            training_data=np.zeros((1, SEQUENCE_LENGTH * len(ALL_FEATURES))),
            feature_names=lime_feature_names, class_names=list(MODELS["fault_mapping"].values()), mode='classification'
        )
        logging.info("All models and artifacts loaded successfully.")
    except Exception as e:
        logging.error(f"Error loading models: {e}", exc_info=True)


def preprocess_sequence(sequence_data):
    df = pd.DataFrame(sequence_data)[ALL_FEATURES]
    scaled_data = MODELS["scaler"].transform(df)
    return np.expand_dims(scaled_data, axis=0)

def create_gnn_input(sequence_data, active_fault_name):
    latest_kpi_data = sequence_data[-1]
    model_feature_order = MODELS["edge_determiner"].feature_name_
    edge_samples_to_predict, potential_edges = [], []
    for kpi_a, kpi_b in itertools.combinations(GNN_KPI_NODES, 2):
        potential_edges.append((kpi_a, kpi_b))
        edge_samples_to_predict.append({'Src_Type': 'KPI', 'Tgt_Type': 'KPI', 'Src_Value': latest_kpi_data.get(kpi_a, 0), 'Tgt_Value': latest_kpi_data.get(kpi_b, 0)})
    for kpi in GNN_KPI_NODES:
        potential_edges.append((kpi, active_fault_name))
        edge_samples_to_predict.append({'Src_Type': 'KPI', 'Tgt_Type': 'Fault', 'Src_Value': latest_kpi_data.get(kpi, 0), 'Tgt_Value': 1})
    predict_df = pd.DataFrame(edge_samples_to_predict)
    predict_df_encoded = pd.get_dummies(predict_df, columns=['Src_Type', 'Tgt_Type'])
    predict_df_encoded = predict_df_encoded.reindex(columns=model_feature_order, fill_value=0)
    predictions = MODELS["edge_determiner"].predict(predict_df_encoded)
    existing_edges = np.array(potential_edges)[predictions == 1]
    sources = [GNN_NODE_TO_IDX[edge[0]] for edge in existing_edges]
    targets = [GNN_NODE_TO_IDX[edge[1]] for edge in existing_edges]
    edge_index = torch.tensor([sources, targets], dtype=torch.long)

    kpi_means, kpi_stds = MODELS["kpi_means"], MODELS["kpi_stds"]
    all_node_features_over_time = []
    for row in sequence_data:
        timestep_features = []
        for kpi_name in GNN_KPI_NODES:
            value, mean, std = row.get(kpi_name, 0), kpi_means.get(kpi_name, 0), kpi_stds.get(kpi_name, 1)
            z_score = (value - mean) / std if std > 0 else 0
            is_outlier = 1.0 if abs(z_score) > 2.0 else 0.0
            timestep_features.append([value, z_score, is_outlier])
        for _ in FAULT_NODES:
            timestep_features.append([0.0, 0.0, 0.0])
        all_node_features_over_time.append(timestep_features)

    fault_node_index_in_fault_list = FAULT_NODES.index(active_fault_name)
    final_fault_node_index = len(GNN_KPI_NODES) + fault_node_index_in_fault_list
    all_node_features_over_time[-1][final_fault_node_index] = [1.0, 0.0, 1.0]
    node_features_np = np.array(all_node_features_over_time).transpose(1, 0, 2)
    node_features_x = torch.tensor(node_features_np, dtype=torch.float)
    return Data(x=node_features_x, edge_index=edge_index)


def predict_root_cause(gnn_data):
    try:
        with torch.no_grad():
            output_scores = MODELS["rca_gnn"](gnn_data)
            predicted_index = torch.argmax(output_scores).item()
            return GNN_KPI_NODES[predicted_index]
    except Exception as e:
        logging.error(f"Error during root cause prediction: {e}", exc_info=True)
        return "Error in RCA"
    
def predict_remediation(predicted_fault, root_cause, latest_kpi_data):
    try:
        best_action, max_score = "No recommendation available", -1
        actions_to_score = CANDIDATE_ACTIONS.get(predicted_fault, [])
        if not actions_to_score: return best_action
        model = MODELS["self_healing"]

        for action in actions_to_score:
            features = {'Detected_Fault': predicted_fault, 'Root_Cause_KPI': root_cause, 'Proposed_Action': action, **latest_kpi_data}
            feature_df = pd.DataFrame([features])
            feature_df_encoded = pd.get_dummies(feature_df, columns=['Detected_Fault', 'Root_Cause_KPI', 'Proposed_Action'])
            feature_df_aligned = feature_df_encoded.reindex(columns=model.feature_name_, fill_value=0)
            score = model.predict(feature_df_aligned)[0]
            if score > max_score:
                max_score, best_action = score, action
        return best_action
    except Exception as e:
        logging.error(f"An error occurred during remediation prediction: {e}", exc_info=True)
        return "Error in Self-Healing"
    
def explain_fault_detection(sequence_data_to_explain, predicted_label_index):
    try:
        lime_feature_names = [f"{kpi}_t-{t}" for t in range(SEQUENCE_LENGTH) for kpi in ALL_FEATURES]
        explainer = lime.lime_tabular.LimeTabularExplainer(
            training_data=np.zeros((1, SEQUENCE_LENGTH * len(ALL_FEATURES))),
            feature_names=lime_feature_names, class_names=list(MODELS["fault_mapping"].values()), mode='classification'
        )
        def predict_fn(flattened_numpy_array):
            reshaped = flattened_numpy_array.reshape(-1, SEQUENCE_LENGTH, len(ALL_FEATURES))
            return MODELS["fault_detector"].predict(reshaped)
        explanation = explainer.explain_instance(
            sequence_data_to_explain.flatten(), predict_fn, num_features=10, labels=(predicted_label_index,)
        )
        return explanation.as_list(label=predicted_label_index)
    except Exception as e:
        logging.error(f"An error during LIME explanation: {e}", exc_info=True)
        return [("Error generating explanation", 0.0)]

def explain_root_cause(gnn_data, prediction_idx):
    """Generates a SHAP explanation for the GNN prediction."""
    logging.info("Generating SHAP explanation for root cause analysis...")
    try:
        def shap_predict_fn(x_flat):
            num_nodes, seq_len, features = len(ALL_GNN_NODES), SEQUENCE_LENGTH, 3
            num_samples = x_flat.shape[0]
            x_reshaped = torch.tensor(x_flat.reshape(num_samples, num_nodes, seq_len, features), dtype=torch.float)
            predictions = []
            for i in range(num_samples):
                graph_sample = Data(x=x_reshaped[i], edge_index=gnn_data.edge_index)
                with torch.no_grad():
                    output = MODELS["rca_gnn"](graph_sample)
                predictions.append(output.numpy())
            return np.vstack(predictions)

        explainer = shap.KernelExplainer(shap_predict_fn, MODELS["shap_background"])
        instance_features_flat = gnn_data.x.numpy().reshape(1, -1)
        shap_values = explainer.shap_values(instance_features_flat, nsamples=50)

        # We select the array for the predicted class.
        shap_values_for_prediction = shap_values[0, :, prediction_idx]
        
        num_nodes, seq_len, num_features = gnn_data.x.shape
        shap_values_reshaped = shap_values_for_prediction.reshape(num_nodes, seq_len, num_features)
        shap_values_per_node = shap_values_reshaped.sum(axis=(1, 2))
        
        explanation_data = {"base_value": explainer.expected_value[prediction_idx], "node_impacts": []}
        for i, node_name in enumerate(ALL_GNN_NODES):
            explanation_data["node_impacts"].append({
                "node_name": node_name,
                "shap_value": float(shap_values_per_node[i])
            })
        return explanation_data
    except Exception as e:
        logging.error(f"An error occurred during SHAP explanation: {e}", exc_info=True)
        return {"error": "Could not generate SHAP explanation."}
    
def determine_action_parameters(action_name, latest_kpi_data):
    """
    Determines specific parameters for a given action based on rules.
    """
    params = {}
    if action_name == 'Change_WiFi_Channel':
        band = latest_kpi_data.get('Band', '2.4GHz')
        params['band'] = band

        if band == '2.4GHz':
            good_channels = [1, 6, 11]
            params['channel'] = 6 
        elif band == '5GHz':
            params['channel'] = 36
        
        return params

    elif action_name == 'Adjust_Channel_Width':
        band = latest_kpi_data.get('Band', '2.4GHz')
        params['band'] = band
        params['width'] = '20MHz'
        return params

    return None

# Flask App Initialization
app = Flask(__name__)

@app.route('/diagnose', methods=['POST'])
def diagnose():
    if not request.is_json: return jsonify({"error": "Request must be JSON"}), 400
    data = request.get_json()
    user_id = data.get("userId")
    if not user_id: return jsonify({"error": "userId is required"}), 400
    if user_id not in DATA_HISTORY: DATA_HISTORY[user_id] = deque(maxlen=SEQUENCE_LENGTH)
    
    kpi_data = {k: v for k, v in data.items() if k not in ["userId", "timestamp"]}
    translated_kpi_data = {KEY_MAPPING.get(key, key): value for key, value in kpi_data.items()}
    DATA_HISTORY[user_id].append(translated_kpi_data)
    
    if len(DATA_HISTORY[user_id]) < SEQUENCE_LENGTH:
        msg = f"Collected {len(DATA_HISTORY[user_id])}/{SEQUENCE_LENGTH} data points."
        return jsonify({"status": "collecting", "message": msg})
    
    sequence_to_process = list(DATA_HISTORY[user_id])
    processed_data_for_fault_detector = preprocess_sequence(sequence_to_process)
    
    prediction_probabilities = MODELS["fault_detector"].predict(processed_data_for_fault_detector)
    predicted_index = np.argmax(prediction_probabilities, axis=1)[0]
    predicted_fault = MODELS["fault_mapping"].get(predicted_index, "Unknown")
    
    if predicted_fault == "normal":
        return jsonify({"status": "diagnosis_complete", "predicted_fault": predicted_fault, "confidence": float(np.max(prediction_probabilities))})
    else:
        lime_explanation = explain_fault_detection(processed_data_for_fault_detector.squeeze(0), predicted_index)
        gnn_input_data = create_gnn_input(sequence_to_process, predicted_fault)
        root_cause = predict_root_cause(gnn_input_data)
        
        rca_prediction_idx = GNN_KPI_NODES.index(root_cause) if root_cause in GNN_KPI_NODES else -1
        rca_explanation = explain_root_cause(gnn_input_data, rca_prediction_idx) if rca_prediction_idx != -1 else None
        
        recommended_action = predict_remediation(predicted_fault, root_cause, sequence_to_process[-1])

        action_params = determine_action_parameters(recommended_action, sequence_to_process[-1])
        
        response_data = {
            "status": "diagnosis_complete",
            "predicted_fault": predicted_fault,
            "fault_explanation": lime_explanation,
            "root_cause": root_cause,
            "rca_explanation": rca_explanation,
            "recommended_action": recommended_action,
            "confidence": float(np.max(prediction_probabilities))
        }
        if action_params:
            response_data["action_parameters"] = action_params
            
        return jsonify(response_data)

if __name__ == '__main__':
    load_models()
    app.run(host='0.0.0.0', port=5001)