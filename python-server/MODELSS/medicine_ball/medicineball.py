from ultralytics import YOLO
import cv2
import numpy as np
import math

# -----------------------------
# Helper math functions
# -----------------------------

def angle_between(a, b, c):
    """
    Angle at point b (in degrees) for triangle a-b-c.
    a, b, c are (x, y).
    """
    a = np.array(a, dtype=float)
    b = np.array(b, dtype=float)
    c = np.array(c, dtype=float)

    ba = a - b
    bc = c - b

    if np.linalg.norm(ba) == 0 or np.linalg.norm(bc) == 0:
        return np.nan

    cos_angle = np.dot(ba, bc) / (np.linalg.norm(ba) * np.linalg.norm(bc))
    cos_angle = np.clip(cos_angle, -1.0, 1.0)
    angle = math.degrees(math.acos(cos_angle))
    return angle


def midpoint(p1, p2):
    return (np.array(p1[:2]) + np.array(p2[:2])) / 2.0


def torso_angle_deg(hip, shoulder):
    """
    Angle of torso relative to vertical.
    0° = perfectly upright, larger = more lean.
    """
    hip = np.array(hip[:2], dtype=float)
    shoulder = np.array(shoulder[:2], dtype=float)
    v = shoulder - hip          # vector hip -> shoulder
    if np.linalg.norm(v) == 0:
        return np.nan

    # vertical reference: pointing straight up: (0, -1)
    ref = np.array([0.0, -1.0], dtype=float)
    cos_ang = np.dot(v, ref) / (np.linalg.norm(v) * np.linalg.norm(ref))
    cos_ang = np.clip(cos_ang, -1.0, 1.0)
    ang = math.degrees(math.acos(cos_ang))
    return abs(ang)   # ignore left/right tilt, just magnitude


# For running mean/variance (for bar path lateral deviation)
class RunningStat:
    def __init__(self):
        self.n = 0
        self.mean = 0.0
        self.M2 = 0.0

    def push(self, x):
        self.n += 1
        delta = x - self.mean
        self.mean += delta / self.n
        delta2 = x - self.mean
        self.M2 += delta * delta2

    @property
    def variance(self):
        if self.n < 2:
            return 0.0
        return self.M2 / (self.n - 1)

def process_medicineball(input_path, output_path, model_path):
    # These affect *how hard* the scoring is (tune if needed)
    TARGET_ROM_RATIO = 0.9     # full ROM when wrist travels ~90% of shoulder-hip distance
    MAX_TORSO_LEAN_DEG = 20.0  # > 20° lean starts losing points
    MAX_BAR_DEVIATION_RATIO = 0.25  # lateral drift up to 25% of shoulder-hip distance

    print(f"Loading YOLO Pose Model from {model_path}...")
    model = YOLO(model_path)

    cap = cv2.VideoCapture(input_path)
    if not cap.isOpened():
        print(f"Error: Could not open video {input_path}")
        return None, 0

    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)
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

    # -----------------------------
    # State Tracking
    # -----------------------------
    # We'll track the "best" rep or accumulate score. 
    # For simplicity, let's score the *entire movement* seen in the clip 
    # or track max extension.
    
    # Let's track the *max extension* achieved and score that.
    max_extension_ratio = 0.0
    max_lean = 0.0
    
    # For bar path deviation (using wrist x-coord)
    wrist_x_stat = RunningStat()
    
    # We need a reference scale (torso length)
    # We'll average torso length over frames to get a stable reference
    torso_lengths = []

    while cap.isOpened():
        success, frame = cap.read()
        if not success:
            break

        results = model(frame, verbose=False)
        
        # Default overlay
        overlay = frame.copy()
        
        if results[0].keypoints is not None and len(results[0].keypoints.data) > 0:
            # Assume 1 person (index 0)
            kp = results[0].keypoints.data[0].cpu().numpy() # (17, 3)

            # Indices (COCO):
            # 5: L Shoulder, 6: R Shoulder
            # 11: L Hip, 12: R Hip
            # 9: L Wrist, 10: R Wrist
            
            # We'll use the side that is more visible or average both if facing front.
            # For side view, usually one side is better. Let's take average of L/R for robustness 
            # or just use the one with higher confidence.
            
            # Let's use midpoints for "center" analysis
            l_sh, r_sh = kp[5], kp[6]
            l_hip, r_hip = kp[11], kp[12]
            l_wrist, r_wrist = kp[9], kp[10]
            
            # Check visibility (conf > 0.5)
            if (l_sh[2] > 0.3 and r_sh[2] > 0.3 and 
                l_hip[2] > 0.3 and r_hip[2] > 0.3):
                
                shoulder_pt = midpoint(l_sh, r_sh)
                hip_pt = midpoint(l_hip, r_hip)
                
                # Torso length (reference)
                torso_len = np.linalg.norm(shoulder_pt - hip_pt)
                if torso_len > 10: # valid detection
                    torso_lengths.append(torso_len)
                    avg_torso_len = sum(torso_lengths) / len(torso_lengths)
                    
                    # Wrist position (average)
                    wrist_pt = midpoint(l_wrist, r_wrist)
                    
                    # 1. Extension (Vertical distance from shoulder to wrist)
                    # We want wrist to go UP.
                    # Vector shoulder -> wrist
                    # Project onto vertical? Or just Euclidean dist if overhead?
                    # Let's use vertical component (y difference). 
                    # Note: y increases downwards. So shoulder_y - wrist_y is positive when wrist is above.
                    vertical_ext = shoulder_pt[1] - wrist_pt[1]
                    
                    # Normalize by torso length
                    ext_ratio = vertical_ext / avg_torso_len
                    max_extension_ratio = max(max_extension_ratio, ext_ratio)
                    
                    # 2. Torso Lean
                    lean = torso_angle_deg(hip_pt, shoulder_pt)
                    max_lean = max(max_lean, lean)
                    
                    # 3. Bar Path (Wrist X stability)
                    # We track variance of wrist X
                    wrist_x_stat.push(wrist_pt[0])
                    
                    # --- VISUALIZATION ---
                    # Draw Skeleton
                    cv2.line(overlay, (int(shoulder_pt[0]), int(shoulder_pt[1])), 
                             (int(hip_pt[0]), int(hip_pt[1])), (0, 255, 255), 3)
                    cv2.line(overlay, (int(shoulder_pt[0]), int(shoulder_pt[1])), 
                             (int(wrist_pt[0]), int(wrist_pt[1])), (255, 0, 255), 3)
                    
                    cv2.circle(overlay, (int(wrist_pt[0]), int(wrist_pt[1])), 8, (0, 0, 255), -1)
                    
                    # Live Stats
                    cv2.putText(overlay, f"Ext Ratio: {ext_ratio:.2f}", (20, 50), 
                                cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
                    cv2.putText(overlay, f"Lean: {lean:.1f} deg", (20, 80), 
                                cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)

        # Blend overlay
        cv2.addWeighted(overlay, 0.7, frame, 0.3, 0, frame)
        writer.write(frame)

    cap.release()
    writer.release()

    # -----------------------------
    # Final Scoring Logic
    # -----------------------------
    # 1. ROM Score (0-40 pts)
    # Target: 0.9 ratio
    rom_score = min(40, (max_extension_ratio / TARGET_ROM_RATIO) * 40)
    
    # 2. Stability Score (0-30 pts)
    # Based on lean. If lean > MAX_TORSO_LEAN_DEG, score drops.
    if max_lean <= 5:
        stability_score = 30
    else:
        # Linear penalty from 5 deg to MAX_TORSO_LEAN_DEG
        penalty = (max_lean - 5) / (MAX_TORSO_LEAN_DEG - 5)
        stability_score = max(0, 30 * (1 - penalty))
        
    # 3. Path Score (0-30 pts)
    # Based on wrist X variance (std dev)
    # Normalize std dev by torso length
    avg_torso = sum(torso_lengths)/len(torso_lengths) if torso_lengths else 100
    wrist_std_dev = math.sqrt(wrist_x_stat.variance)
    deviation_ratio = wrist_std_dev / avg_torso
    
    if deviation_ratio < 0.05: # very stable
        path_score = 30
    else:
        # Penalty up to MAX_BAR_DEVIATION_RATIO
        penalty = (deviation_ratio - 0.05) / (MAX_BAR_DEVIATION_RATIO - 0.05)
        path_score = max(0, 30 * (1 - penalty))
        
    total_score = rom_score + stability_score + path_score
    
    print(f"Final Score: {total_score:.1f}/100")
    print(f"  ROM: {rom_score:.1f}, Stab: {stability_score:.1f}, Path: {path_score:.1f}")
    
    return output_path, float(total_score)
