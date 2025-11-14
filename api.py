from flask import Flask, request, jsonify
from flask_cors import CORS
import tensorflow as tf
from tensorflow.keras.preprocessing import image
import numpy as np
import os
from werkzeug.utils import secure_filename
import json
import time
import threading

# --- Flask setup ---
app = Flask(__name__)
CORS(app)  # Enable Cross-Origin requests

# --- Model Load ---
MODEL_PATH = "densenet121_model.h5"
model = tf.keras.models.load_model(MODEL_PATH)

# --- Image parameters ---
IMG_SIZE = (224, 224)  # same as training
UPLOAD_FOLDER = "static/uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# --- Data files ---
USERS_FILE = "users.json"
HISTORY_FILE = "history.json"

# Simple thread lock for file writes
_file_lock = threading.Lock()


def _load_json(path, default):
    if not os.path.exists(path):
        return default
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def _save_json(path, data):
    # atomic write
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
    os.replace(tmp, path)


# --- Class names ---
# Ordered to match the training folders under archive/train
class_names = [
    'ashgourd_fresh',
    'ashgourd_nitrogen',
    'ashgourd_potassium',
    'bittergourd_fresh',
    'bittergourd_nitrogen',
    'bittergourd_potassium',
    'snakegourd_fresh',
    'snakegourd_nitrogen',
    'snakegourd_potassium',
]

# Fertilizer suggestions by nutrient keyword
FERTILIZER_SUGGESTIONS = {
    'nitrogen': ['Urea (46% N) - apply as per soil test', 'Compost or FYM to improve N availability'],
    'potassium': ['Muriate of Potash (MOP)', 'Potassium sulfate (if chloride sensitive)'],
    'phosphorus': ['Single Super Phosphate (SSP)', 'Bone meal or rock phosphate'],
    'magnesium': ['Epsom salt (MgSO4)', 'Dolomite (if soil pH low)'],
    'sulphur': ['Elemental sulfur', 'Gypsum (calcium sulfate)'],
    'zinc': ['Zinc sulfate (ZnSO4)', 'Foliar spray of Zn chelate'],
}

# --- Prediction Route ---
@app.route('/predict', methods=['POST'])
def predict():
    # Accept both "file" and "image" keys
    if 'file' in request.files:
        uploaded_file = request.files['file']
    elif 'image' in request.files:
        uploaded_file = request.files['image']
    else:
        return jsonify({'error': 'No file part'}), 400

    if uploaded_file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    # Save and preprocess
    filename = secure_filename(uploaded_file.filename)
    filepath = os.path.join(UPLOAD_FOLDER, filename)
    uploaded_file.save(filepath)

    try:
        # Load image
        img = image.load_img(filepath, target_size=IMG_SIZE)
        img_array = image.img_to_array(img)
        img_array = np.expand_dims(img_array, axis=0)
        img_array = img_array / 255.0

        # Predict
        preds = model.predict(img_array)
        pred_class = np.argmax(preds, axis=1)[0]
        pred_confidence = float(np.max(preds))

        predicted_label = class_names[pred_class] if pred_class < len(class_names) else str(pred_class)

        # Determine fertilizer suggestions (if not fresh)
        fertilizers = []
        if not predicted_label.endswith('_fresh'):
            # Extract nutrient keyword from label
            # expected label like 'ashgourd_nitrogen' -> nutrient = 'nitrogen'
            parts = predicted_label.split('_')
            if len(parts) >= 2:
                nutrient = parts[-1].lower()
                if nutrient in FERTILIZER_SUGGESTIONS:
                    fertilizers = FERTILIZER_SUGGESTIONS[nutrient]
                    # Add dosage and application info
                    fertilizers = [
                        {
                            'name': fert.split(' - ')[0] if ' - ' in fert else fert,
                            'dosage': '2-3 kg per acre' if 'Urea' in fert else '1-2 kg per acre',
                            'method': 'Apply as soil treatment' if 'soil' in fert.lower() else 'Foliar spray recommended',
                            'frequency': 'Every 2-3 weeks during growing season'
                        }
                        for fert in fertilizers
                    ]

        response = {
            "predicted_class": predicted_label,
            "confidence": round(pred_confidence, 4),
            "fertilizers": fertilizers
        }

        # Save history if username provided
        username = request.form.get('username') or request.args.get('username')
        if username:
            try:
                # Create history entry
                entry = {
                    'username': username,
                    'predicted_class': predicted_label,
                    'confidence': round(pred_confidence, 4),
                    'fertilizers': fertilizers,
                    'timestamp': int(time.time()),
                    'image_path': filepath
                }
                # Save to history file with file lock
                with _file_lock:
                    histories = _load_json(HISTORY_FILE, [])
                    histories.append(entry)
                    _save_json(HISTORY_FILE, histories)
                    print(f"History saved for user {username}")
            except Exception as e:
                print(f"Error saving history: {str(e)}")
            # don't fail prediction on history write error
            pass
        return jsonify(response)
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- Auth endpoints ---
@app.route('/register', methods=['POST'])
def register():
    data = request.get_json(force=True)
    username = data.get('username', '').strip()
    password = data.get('password', '').strip()
    email = data.get('email', '').strip()

    if not username or not password:
        return jsonify({'error': 'username and password required'}), 400

    with _file_lock:
        users = _load_json(USERS_FILE, [])
        if any(u['username'] == username for u in users):
            return jsonify({'error': 'username exists'}), 400
        users.append({'username': username, 'password': password, 'email': email})
        _save_json(USERS_FILE, users)

    return jsonify({'message': 'registered successfully'})


@app.route('/login', methods=['POST'])
def login():
    data = request.get_json(force=True)
    username = data.get('username', '').strip()
    password = data.get('password', '').strip()
    if not username or not password:
        return jsonify({'error': 'username and password required'}), 400

    users = _load_json(USERS_FILE, [])
    user = next((u for u in users if u['username'] == username and u['password'] == password), None)
    if not user:
        return jsonify({'error': 'invalid credentials'}), 401
    return jsonify({'message': 'login successful', 'username': username})


@app.route('/history', methods=['GET'])
def get_history():
    username = request.args.get('username')
    if not username:
        return jsonify({'error': 'username required'}), 400
    histories = _load_json(HISTORY_FILE, [])
    user_hist = [h for h in histories if h.get('username') == username]
    return jsonify({'history': user_hist})


@app.route('/history', methods=['POST'])
def add_history():
    data = request.get_json(force=True)
    username = data.get('username')
    predicted_class = data.get('predicted_class')
    confidence = data.get('confidence')
    fertilizers = data.get('fertilizers', [])
    if not username or not predicted_class:
        return jsonify({'error': 'username and predicted_class required'}), 400
    entry = {
        'username': username,
        'predicted_class': predicted_class,
        'confidence': confidence,
        'fertilizers': fertilizers,
        'timestamp': int(time.time())
    }
    with _file_lock:
        histories = _load_json(HISTORY_FILE, [])
        histories.append(entry)
        _save_json(HISTORY_FILE, histories)
    return jsonify({'message': 'saved'})

# --- Health Check ---
@app.route('/')
def index():
    return jsonify({"message": "Flask API running successfully!"})

# --- Run ---
if __name__ == '__main__':
    app.run(debug=True)
