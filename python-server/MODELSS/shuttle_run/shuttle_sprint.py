import cv2
import numpy as np
from ultralytics import YOLO
from time import time
from collections import deque

# --- VISUAL STYLING ---
COLOR_A = (0, 255, 0)      # Green for Start/Point A
COLOR_B = (0, 165, 255)    # Orange for Turn/Point B
COLOR_PATH = (0, 0, 255)   # Red for motion trail (Feet)
COLOR_PATH_HEAD = (255, 0, 255) # Magenta for Head
COLOR_PATH_TORSO = (255, 255, 0) # Cyan for Torso
COLOR_TEXT = (255, 255, 255)
FONT = cv2.FONT_HERSHEY_SIMPLEX

class SuperShuttleAnalyzer:
    def __init__(self, video_path, model_path):
        print(f"Initializing YOLOv8 Pose Model from {model_path}...")
        self.model = YOLO(model_path)
        self.cap = cv2.VideoCapture(video_path)
        
        # --- State Management ---
        self.state = "CALIBRATING" 
        self.calib_phase = "OUTBOUND"
        
        # --- Calibration Data ---
        self.start_pos_x = None      
        self.far_turn_x = None   
        self.left_bound = 0
        self.right_bound = 0
        self.pixels_per_meter = 0
        
        # --- Analysis Data ---
        self.laps = 0
        self.session_start_time = 0
        self.lap_start_time = 0
        self.can_cross = False 
        self.last_dir = None
        
        # --- Metrics ---
        self.lap_times = []
        self.speeds = []
        self.top_speed = 0.0
        self.fastest_lap_time = float('inf')
        
        # --- Visual Data ---
        # Deque stores (x, y) tuples for path tracking
        self.path_history = deque(maxlen=40)
        self.path_history_head = deque(maxlen=40)
        self.path_history_torso = deque(maxlen=40)
        # Deque for smoothing the X detection for crossing logic
        self.smoothing_x = deque(maxlen=5)
        
    def get_body_positions(self, results):
        """Returns dictionary with positions or None"""
        if results[0].keypoints is None or len(results[0].keypoints.data) == 0:
            return None
            
        keypoints = results[0].keypoints.data[0].cpu().numpy()
        if len(keypoints) <= 16: return None

        # --- Feet ---
        # 15=Left Ankle, 16=Right Ankle
        l_ankle = keypoints[15]
        r_ankle = keypoints[16]
        
        valid_ankles = []
        if l_ankle[2] > 0.5: valid_ankles.append(l_ankle[:2])
        if r_ankle[2] > 0.5: valid_ankles.append(r_ankle[:2])
        
        if not valid_ankles: return None
        
        avg_x = sum(p[0] for p in valid_ankles) / len(valid_ankles)
        avg_y = sum(p[1] for p in valid_ankles) / len(valid_ankles)

        self.smoothing_x.append(avg_x)
        smooth_x = sum(self.smoothing_x) / len(self.smoothing_x)
        
        feet_pos = (int(smooth_x), int(avg_y))
        raw_x = avg_x

        # --- Head ---
        # 0=Nose
        nose = keypoints[0]
        head_pos = None
        if nose[2] > 0.5:
            head_pos = (int(nose[0]), int(nose[1]))

        # --- Torso ---
        # Midpoint of shoulders (5,6) and hips (11,12)
        l_sh = keypoints[5]
        r_sh = keypoints[6]
        l_hip = keypoints[11]
        r_hip = keypoints[12]
        
        torso_pos = None
        if l_sh[2]>0.5 and r_sh[2]>0.5 and l_hip[2]>0.5 and r_hip[2]>0.5:
            mid_sh_x = (l_sh[0]+r_sh[0])/2
            mid_sh_y = (l_sh[1]+r_sh[1])/2
            mid_hip_x = (l_hip[0]+r_hip[0])/2
            mid_hip_y = (l_hip[1]+r_hip[1])/2
            torso_pos = (int((mid_sh_x+mid_hip_x)/2), int((mid_sh_y+mid_hip_y)/2))

        return {
            "feet": feet_pos,
            "raw_x": raw_x,
            "head": head_pos,
            "torso": torso_pos
        }

    def draw_visuals(self, frame, body_pos):
        # Draw Bounds
        if self.state == "RUNNING":
            cv2.line(frame, (int(self.left_bound), 0), (int(self.left_bound), frame.shape[0]), COLOR_A, 2)
            cv2.line(frame, (int(self.right_bound), 0), (int(self.right_bound), frame.shape[0]), COLOR_B, 2)
            
            # Labels
            cv2.putText(frame, "START", (int(self.left_bound)+10, 50), FONT, 0.8, COLOR_A, 2)
            cv2.putText(frame, "TURN", (int(self.right_bound)-100, 50), FONT, 0.8, COLOR_B, 2)

        # Draw Paths
        if body_pos:
            self.path_history.append(body_pos["feet"])
            if body_pos["head"]: self.path_history_head.append(body_pos["head"])
            if body_pos["torso"]: self.path_history_torso.append(body_pos["torso"])
            
            # Draw trails
            for i in range(1, len(self.path_history)):
                cv2.line(frame, self.path_history[i-1], self.path_history[i], COLOR_PATH, 2)
            for i in range(1, len(self.path_history_head)):
                cv2.line(frame, self.path_history_head[i-1], self.path_history_head[i], COLOR_PATH_HEAD, 2)
            for i in range(1, len(self.path_history_torso)):
                cv2.line(frame, self.path_history_torso[i-1], self.path_history_torso[i], COLOR_PATH_TORSO, 2)

            # Draw current points
            cv2.circle(frame, body_pos["feet"], 8, COLOR_PATH, -1)
            if body_pos["head"]: cv2.circle(frame, body_pos["head"], 5, COLOR_PATH_HEAD, -1)
            if body_pos["torso"]: cv2.circle(frame, body_pos["torso"], 6, COLOR_PATH_TORSO, -1)

        # Draw HUD
        cv2.rectangle(frame, (0, 0), (300, 160), (0, 0, 0), -1)
        cv2.putText(frame, f"STATE: {self.state}", (10, 30), FONT, 0.7, COLOR_TEXT, 2)
        
        if self.state == "RUNNING":
            cv2.putText(frame, f"LAPS: {self.laps}", (10, 60), FONT, 0.7, (0, 255, 255), 2)
            
            # Current Lap Time
            current_time = time() - self.lap_start_time
            cv2.putText(frame, f"TIME: {current_time:.1f}s", (10, 90), FONT, 0.7, COLOR_TEXT, 2)
            
            # Fastest Lap
            fast_str = f"{self.fastest_lap_time:.1f}s" if self.fastest_lap_time != float('inf') else "--"
            cv2.putText(frame, f"BEST: {fast_str}", (10, 120), FONT, 0.7, (0, 255, 0), 2)
            
            # Speed
            if self.speeds:
                cv2.putText(frame, f"SPEED: {self.speeds[-1]:.1f} m/s", (150, 90), FONT, 0.6, COLOR_TEXT, 1)

def process_shuttle_run(input_path, output_path, model_path):
    analyzer = SuperShuttleAnalyzer(input_path, model_path)
    
    if not analyzer.cap.isOpened():
        print(f"Error: Could not open video {input_path}")
        return None, 0

    w = int(analyzer.cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(analyzer.cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = analyzer.cap.get(cv2.CAP_PROP_FPS)
    if fps == 0: fps = 30

    # Codec Fallback Logic
    success = False
    try:
        fourcc = cv2.VideoWriter_fourcc(*"avc1")
        writer = cv2.VideoWriter(output_path, fourcc, fps, (w, h))
        if writer.isOpened():
            success = True
    except:
        pass
    
    if not success:
        try:
            new_output_path = output_path.rsplit('.', 1)[0] + ".webm"
            fourcc = cv2.VideoWriter_fourcc(*"VP80")
            writer = cv2.VideoWriter(new_output_path, fourcc, fps, (w, h))
            if writer.isOpened():
                output_path = new_output_path
                success = True
        except:
            pass

    if not success:
        print("Warning: avc1 and VP80 failed, falling back to mp4v")
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        writer = cv2.VideoWriter(output_path, fourcc, fps, (w, h))

    # Heuristic Calibration for Server Mode:
    analyzer.left_bound = w * 0.15
    analyzer.right_bound = w * 0.85
    analyzer.pixels_per_meter = (analyzer.right_bound - analyzer.left_bound) / 20.0 # Assume 20m
    analyzer.state = "RUNNING" # Skip calibration phase
    analyzer.session_start_time = time()
    analyzer.lap_start_time = time()

    while analyzer.cap.isOpened():
        success, frame = analyzer.cap.read()
        if not success:
            break

        results = analyzer.model(frame, verbose=False)
        body_pos = analyzer.get_body_positions(results)
        
        if body_pos:
            x = body_pos["raw_x"]
            
            # --- LOGIC ---
            if analyzer.state == "RUNNING":
                # Check crossing bounds
                # 0 = Left (Start), 1 = Right (Turn)
                
                # Determine current zone
                in_left_zone = x < analyzer.left_bound
                in_right_zone = x > analyzer.right_bound
                
                # Crossing Logic
                if in_right_zone and analyzer.can_cross and analyzer.last_dir != "RIGHT":
                    # Reached Turn Point
                    analyzer.laps += 0.5 # Half lap
                    analyzer.can_cross = False # Must leave zone to cross again
                    analyzer.last_dir = "RIGHT"
                    print(f"Turn Reached! Laps: {analyzer.laps}")
                    
                elif in_left_zone and analyzer.can_cross and analyzer.last_dir != "LEFT":
                    # Reached Start Point (Completed Lap)
                    analyzer.laps += 0.5
                    analyzer.can_cross = False
                    analyzer.last_dir = "LEFT"
                    
                    # Lap Timing
                    lap_dur = time() - analyzer.lap_start_time
                    analyzer.lap_start_time = time()
                    analyzer.lap_times.append(lap_dur)
                    if lap_dur < analyzer.fastest_lap_time:
                        analyzer.fastest_lap_time = lap_dur
                    
                    print(f"Lap Completed! Time: {lap_dur:.2f}s")

                # Reset crossing ability when in middle
                if not in_left_zone and not in_right_zone:
                    analyzer.can_cross = True
                    
                # Speed Calc (Instantaneous)
                if len(analyzer.path_history) > 1:
                    p1 = analyzer.path_history[-2]
                    p2 = analyzer.path_history[-1]
                    dist_px = np.sqrt((p1[0]-p2[0])**2 + (p1[1]-p2[1])**2)
                    speed_mps = (dist_px / analyzer.pixels_per_meter) * fps # px/frame * fps = px/sec -> m/s
                    # Smooth speed
                    analyzer.speeds.append(speed_mps)
                    if len(analyzer.speeds) > 10: analyzer.speeds.pop(0)

        analyzer.draw_visuals(frame, body_pos)
        writer.write(frame)

    analyzer.cap.release()
    writer.release()
    
    best_time = analyzer.fastest_lap_time if analyzer.fastest_lap_time != float('inf') else 0.0
    print(f"Processing complete. Best Lap: {best_time:.2f}s")
    return output_path, float(best_time)
