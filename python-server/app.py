import os
import sys
import mimetypes
from flask import Flask, request, jsonify, send_file
from werkzeug.utils import secure_filename
import datetime

# Import processing functions
from MODELSS.football_juggling.test import process_juggling
from MODELSS.hockey.test_hockey import process_hockey
from MODELSS.volleyball.test_volleyball import process_volleyball
# New Fitness Models
from MODELSS.plank.plank import process_plank
from MODELSS.pullups.pullups import process_pullups
from MODELSS.pushups.pushups import process_pushups
from MODELSS.situps.situps import process_situps
from MODELSS.squat.squat import process_squats
from MODELSS.vertical_jump.vertical_jump import process_vertical_jump
# Additional Models
from MODELSS.height_measurement.height_og import process_height
from MODELSS.medicine_ball.medicineball import process_medicineball
from MODELSS.shuttle_run.shuttle_sprint import process_shuttle_run

app = Flask(__name__)

# Base Directory
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Configuration
UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
OUTPUT_FOLDER = os.path.join(BASE_DIR, 'outputs')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(OUTPUT_FOLDER, exist_ok=True)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['OUTPUT_FOLDER'] = OUTPUT_FOLDER

# Model Paths (Absolute paths are safer)
MODELS_DIR = os.path.join(BASE_DIR, 'MODELSS')

JUGGLING_MODEL = os.path.join(MODELS_DIR, 'football_juggling', 'juggling.pt')
HOCKEY_PLAYER_MODEL = os.path.join(MODELS_DIR, 'hockey', 'field_hockey.pt')
HOCKEY_BALL_MODEL = os.path.join(MODELS_DIR, 'hockey', 'hockey_ball.pt')
VOLLEYBALL_MODEL = os.path.join(MODELS_DIR, 'volleyball', 'volleyball.pt')
POSE_MODEL = os.path.join(MODELS_DIR, 'yolo11n-pose.pt')


def get_input_path(req, app_config):
    """Helper to resolve input path from either JSON path or File Upload"""
    input_path = None
    filename = None
    
    # Case 1: JSON request with file path (from Multer/Node server)
    if req.is_json:
        data = req.get_json()
        if 'video_path' in data:
            provided_path = data['video_path']
            if os.path.exists(provided_path):
                input_path = provided_path
                filename = os.path.basename(input_path)
            else:
                return None, None, "File does not exist at provided path"
        else:
            return None, None, "JSON body must contain 'video_path'"

    # Case 2: Direct File Upload (Multipart)
    elif 'video' in req.files:
        file = req.files['video']
        if file.filename == '':
            return None, None, "No selected file"
        
        filename = secure_filename(file.filename)
        timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        save_path = os.path.join(app_config['UPLOAD_FOLDER'], f"upload_{timestamp}_{filename}")
        file.save(save_path)
        input_path = save_path
    
    else:
        return None, None, "No 'video' file or 'video_path' provided"

    return input_path, filename, None

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "timestamp": datetime.datetime.now().isoformat()})

import json

# ... imports ...

@app.route('/analyze/football-juggling', methods=['POST'])
def analyze_juggling():
    input_path, filename, error = get_input_path(request, app.config)
    if error:
        return jsonify({"error": error}), 400

    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    output_filename = f"output_juggling_{timestamp}_{filename}"
    output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
    
    try:
        result_path, count = process_juggling(input_path, output_path, JUGGLING_MODEL)
        
        if result_path:
            # Return file with stats in header
            mime_type, _ = mimetypes.guess_type(result_path)
            response = send_file(result_path, mimetype=mime_type or 'video/mp4')
            response.headers['X-Analysis-Stats'] = json.dumps({"juggles_count": count})
            return response
        else:
            return jsonify({"error": "Processing failed"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/analyze/hockey', methods=['POST'])
def analyze_hockey():
    input_path, filename, error = get_input_path(request, app.config)
    if error:
        return jsonify({"error": error}), 400

    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    output_filename = f"output_hockey_{timestamp}_{filename}"
    output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
    
    try:
        result_path = process_hockey(input_path, output_path, HOCKEY_PLAYER_MODEL, HOCKEY_BALL_MODEL)
        
        if result_path:
            mime_type, _ = mimetypes.guess_type(result_path)
            response = send_file(result_path, mimetype=mime_type or 'video/mp4')
            response.headers['X-Analysis-Stats'] = json.dumps({})
            return response
        else:
            return jsonify({"error": "Processing failed"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/analyze/volleyball', methods=['POST'])
def analyze_volleyball():
    input_path, filename, error = get_input_path(request, app.config)
    if error:
        return jsonify({"error": error}), 400

    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    output_filename = f"output_volleyball_{timestamp}_{filename}"
    output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
    
    try:
        result_path, stats = process_volleyball(input_path, output_path, VOLLEYBALL_MODEL)
        
        if result_path:
            mime_type, _ = mimetypes.guess_type(result_path)
            response = send_file(result_path, mimetype=mime_type or 'video/mp4')
            response.headers['X-Analysis-Stats'] = json.dumps({"player_stats": stats})
            return response
        else:
            return jsonify({"error": "Processing failed"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ----------------- NEW FITNESS ROUTES -----------------

@app.route('/analyze/plank', methods=['POST'])
def analyze_plank():
    input_path, filename, error = get_input_path(request, app.config)
    if error: return jsonify({"error": error}), 400

    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    output_filename = f"output_plank_{timestamp}_{filename}"
    output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
    
    try:
        result_path, duration = process_plank(input_path, output_path, POSE_MODEL)
        if result_path:
            mime_type, _ = mimetypes.guess_type(result_path)
            response = send_file(result_path, mimetype=mime_type or 'video/mp4')
            response.headers['X-Analysis-Stats'] = json.dumps({"duration_seconds": duration})
            return response
        return jsonify({"error": "Processing failed"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/analyze/pullups', methods=['POST'])
def analyze_pullups():
    input_path, filename, error = get_input_path(request, app.config)
    if error: return jsonify({"error": error}), 400

    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    output_filename = f"output_pullups_{timestamp}_{filename}"
    output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
    
    try:
        result_path, count = process_pullups(input_path, output_path, POSE_MODEL)
        if result_path:
            mime_type, _ = mimetypes.guess_type(result_path)
            response = send_file(result_path, mimetype=mime_type or 'video/mp4')
            response.headers['X-Analysis-Stats'] = json.dumps({"reps": count})
            return response
        return jsonify({"error": "Processing failed"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/analyze/pushups', methods=['POST'])
def analyze_pushups():
    input_path, filename, error = get_input_path(request, app.config)
    if error: return jsonify({"error": error}), 400

    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    output_filename = f"output_pushups_{timestamp}_{filename}"
    output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
    
    try:
        result_path, count = process_pushups(input_path, output_path, POSE_MODEL)
        if result_path:
            mime_type, _ = mimetypes.guess_type(result_path)
            response = send_file(result_path, mimetype=mime_type or 'video/mp4')
            response.headers['X-Analysis-Stats'] = json.dumps({"reps": count})
            return response
        return jsonify({"error": "Processing failed"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/analyze/situps', methods=['POST'])
def analyze_situps():
    input_path, filename, error = get_input_path(request, app.config)
    if error: return jsonify({"error": error}), 400

    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    output_filename = f"output_situps_{timestamp}_{filename}"
    output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
    
    try:
        result_path, count = process_situps(input_path, output_path, POSE_MODEL)
        if result_path:
            mime_type, _ = mimetypes.guess_type(result_path)
            response = send_file(result_path, mimetype=mime_type or 'video/mp4')
            response.headers['X-Analysis-Stats'] = json.dumps({"reps": count})
            return response
        return jsonify({"error": "Processing failed"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/analyze/squats', methods=['POST'])
def analyze_squats():
    input_path, filename, error = get_input_path(request, app.config)
    if error: return jsonify({"error": error}), 400

    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    output_filename = f"output_squats_{timestamp}_{filename}"
    output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
    
    try:
        result_path, count = process_squats(input_path, output_path, POSE_MODEL)
        if result_path:
            mime_type, _ = mimetypes.guess_type(result_path)
            response = send_file(result_path, mimetype=mime_type or 'video/mp4')
            response.headers['X-Analysis-Stats'] = json.dumps({"reps": count})
            return response
        return jsonify({"error": "Processing failed"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/analyze/vertical-jump', methods=['POST'])
def analyze_vertical_jump():
    input_path, filename, error = get_input_path(request, app.config)
    if error: return jsonify({"error": error}), 400

    # Get user height from request body if available, else default
    user_height = 170
    if request.form.get('height_cm'):
        try:
            user_height = float(request.form.get('height_cm'))
        except:
            pass

    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    output_filename = f"output_jump_{timestamp}_{filename}"
    output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
    
    try:
        result_path, max_height = process_vertical_jump(input_path, output_path, POSE_MODEL, user_height)
        if result_path:
            mime_type, _ = mimetypes.guess_type(result_path)
            response = send_file(result_path, mimetype=mime_type or 'video/mp4')
            response.headers['X-Analysis-Stats'] = json.dumps({"max_height_cm": max_height})
            return response
        return jsonify({"error": "Processing failed"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/analyze/height-measurement', methods=['POST'])
def analyze_height():
    input_path, filename, error = get_input_path(request, app.config)
    if error: return jsonify({"error": error}), 400

    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    output_filename = f"output_height_{timestamp}_{filename}"
    output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
    
    try:
        result_path, avg_height = process_height(input_path, output_path, POSE_MODEL)
        if result_path:
            mime_type, _ = mimetypes.guess_type(result_path)
            response = send_file(result_path, mimetype=mime_type or 'video/mp4')
            response.headers['X-Analysis-Stats'] = json.dumps({"avg_height_cm": avg_height})
            return response
        return jsonify({"error": "Processing failed"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/analyze/medicine-ball', methods=['POST'])
def analyze_medicine_ball():
    input_path, filename, error = get_input_path(request, app.config)
    if error: return jsonify({"error": error}), 400

    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    output_filename = f"output_medicine_{timestamp}_{filename}"
    output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
    
    try:
        result_path, score = process_medicineball(input_path, output_path, POSE_MODEL)
        if result_path:
            mime_type, _ = mimetypes.guess_type(result_path)
            response = send_file(result_path, mimetype=mime_type or 'video/mp4')
            response.headers['X-Analysis-Stats'] = json.dumps({"score": score})
            return response
        return jsonify({"error": "Processing failed"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/analyze/shuttle-run', methods=['POST'])
def analyze_shuttle_run():
    input_path, filename, error = get_input_path(request, app.config)
    if error: return jsonify({"error": error}), 400

    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    output_filename = f"output_shuttle_{timestamp}_{filename}"
    output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
    
    try:
        result_path, best_time = process_shuttle_run(input_path, output_path, POSE_MODEL)
        if result_path:
            mime_type, _ = mimetypes.guess_type(result_path)
            response = send_file(result_path, mimetype=mime_type or 'video/mp4')
            response.headers['X-Analysis-Stats'] = json.dumps({"best_lap_time": best_time})
            return response
        return jsonify({"error": "Processing failed"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/outputs/<filename>')
def download_file(filename):
    return send_file(os.path.join(app.config['OUTPUT_FOLDER'], filename))

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=3000, debug=True)