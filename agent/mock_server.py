from flask import Flask, request, jsonify
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s - SERVER - %(levelname)s - %(message)s')

app = Flask(__name__)

@app.route('/api/data/ingest', methods=['POST'])
def receive_data():
    """
    This endpoint listens for data from the agent,
    prints it, and returns a success message.
    """
    if request.is_json:
        data = request.get_json()
        logging.info("Received data from agent:")
        import json
        print(json.dumps(data, indent=2))
        return jsonify({"status": "success", "message": "Data received"}), 200
    else:
        return jsonify({"status": "error", "message": "Request must be JSON"}), 400

if __name__ == '__main__':
    # Run the server on port 7189, accessible from the local network
    app.run(host='0.0.0.0', port=7189)