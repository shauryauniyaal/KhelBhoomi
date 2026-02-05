# ============================================
# Overhead Medicine Ball Press - Form Scoring
# Side view, YOLO11-Pose
# ============================================
# Install before running (Colab / terminal):
# !pip install ultralytics opencv-python

from ultralytics import YOLO
import cv2
import numpy as np
import math

# -----------------------------
# USER SETTINGS
# -----------------------------
video_path = input("Enter video path: ").strip()
# Remove quotes if present (common when copying paths in Windows)
if video_path.startswith('"') and video_path.endswith('"'):
    video_path = video_path[1:-1]

if not video_path:
    print("No path entered. Exiting.")
    exit()

output_path = "medicine_output.mp4"     # output video
model_path = "yolo11n-pose.pt"                         # or yolo11s-pose.pt etc.

# These affect *how hard* the scoring is (tune if needed)
TARGET_ROM_RATIO = 0.9     # full ROM when wrist travels ~90% of shoulder-hip distance
MAX_TORSO_LEAN_DEG = 20.0  # > 20° lean starts losing points
MAX_BAR_DEVIATION_RATIO = 0.25  # lateral drift up to 25% of shoulder-hip distance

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

    @property
    def std(self):
        return math.sqrt(self.variance)


# -----------------------------
# Load YOLO11-Pose model
# -----------------------------
model = YOLO(model_path)

# -----------------------------
# Open video + prepare writer
# -----------------------------
cap = cv2.VideoCapture(video_path)
if not cap.isOpened():
    raise RuntimeError(f"Could not open video: {video_path}")

fps = cap.get(cv2.CAP_PROP_FPS)
width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

fourcc = cv2.VideoWriter_fourcc(*"mp4v")
out = cv2.VideoWriter(output_path, fourcc, fps, (width, height))

# -----------------------------
# Tracking variables for scores
# -----------------------------
min_wrist_y = None
max_wrist_y = None
running_body_len = RunningStat()   # shoulder-hip distance
running_bar_x = RunningStat()      # wrist x for bar path verticality

min_elbow_angle = None             # best (smallest) elbow angle = more extension
max_torso_angle = 0.0              # maximum lean observed

# Throw Counting
throw_count = 0
throw_state = 0 # 0: Down/Ready, 1: Going Up, 2: Released/Top
prev_wrist_y = None
throw_start_y = 0
max_throw_velocity = 0
max_throw_angle = 0

frame_id = 0
valid_frames = 0

# -----------------------------
# Main loop
# -----------------------------
while True:
    ret, frame = cap.read()
    if not ret:
        break

    results = model(frame, verbose=False)[0]

    # Scores calculated but NOT shown on video
    overall_score = 0.0
    rom_score = 0.0
    lockout_score = 0.0
    bar_path_score = 0.0
    torso_score = 0.0
    
    current_elbow_ang = 0
    current_speed = 0

    if results.keypoints is not None and len(results.keypoints) > 0:
        # Take first detected person (assume single lifter)
        kpts = results.keypoints.data[0].cpu().numpy()  # (17, 3)

        # COCO keypoints indices in Ultralytics:
        # 5: left shoulder,  6: right shoulder
        # 7: left elbow,     8: right elbow
        # 9: left wrist,    10: right wrist
        # 11: left hip,     12: right hip
        # 15: left ankle,   16: right ankle
        L_sh, R_sh = kpts[5][:2], kpts[6][:2]
        L_el, R_el = kpts[7][:2], kpts[8][:2]
        L_wr, R_wr = kpts[9][:2], kpts[10][:2]
        L_hip, R_hip = kpts[11][:2], kpts[12][:2]

        def valid(p): return not np.allclose(p, 0)

        if all(map(valid, [L_sh, R_sh, L_el, R_el, L_wr, R_wr, L_hip, R_hip])):
            valid_frames += 1

            # Use mid-shoulder, mid-hip for torso + body length
            shoulder_mid = midpoint(L_sh, R_sh)
            hip_mid = midpoint(L_hip, R_hip)

            body_len = np.linalg.norm(shoulder_mid - hip_mid)
            if body_len > 0:
                running_body_len.push(body_len)

            # Choose pressing arm = arm with larger upward lift
            # (y increases downward, so shoulder_y - wrist_y > 0 = wrist above shoulder)
            right_lift = R_sh[1] - R_wr[1]
            left_lift  = L_sh[1] - L_wr[1]

            if abs(right_lift) >= abs(left_lift):
                shoulder = R_sh
                elbow    = R_el
                wrist    = R_wr
                lift     = right_lift
            else:
                shoulder = L_sh
                elbow    = R_el  # still use R_el? Better to match side; but side-view: only front arm matters.
                elbow    = L_el
                wrist    = L_wr
                lift     = left_lift

            wrist_x, wrist_y = wrist[0], wrist[1]

            # Calculate Elbow Angle early for throw logic
            current_elbow_ang = angle_between(shoulder, elbow, wrist)
            if np.isnan(current_elbow_ang): current_elbow_ang = 0

            # -------------------------
            # Track ROM (wrist_y range)
            # -------------------------
            # lower on screen = bigger y, higher = smaller y
            if min_wrist_y is None:
                min_wrist_y = wrist_y
                max_wrist_y = wrist_y
            else:
                min_wrist_y = min(min_wrist_y, wrist_y)  # highest point
                max_wrist_y = max(max_wrist_y, wrist_y)  # lowest point

            # -------------------------
            # Elbow lockout
            # -------------------------
            elbow_ang = angle_between(shoulder, elbow, wrist)
            if not np.isnan(elbow_ang):
                if min_elbow_angle is None:
                    min_elbow_angle = elbow_ang
                else:
                    min_elbow_angle = min(min_elbow_angle, elbow_ang)

            # -------------------------
            # Torso angle / stability
            # -------------------------
            t_angle = torso_angle_deg(hip_mid, shoulder_mid)
            if not np.isnan(t_angle):
                max_torso_angle = max(max_torso_angle, t_angle)

            # -------------------------
            # Bar path verticality (use wrist x)
            # -------------------------
            running_bar_x.push(wrist_x)
            
            # -------------------------
            # Throw Counting Logic
            # -------------------------
            if prev_wrist_y is not None:
                dy = wrist_y - prev_wrist_y # Change in Y
                current_speed = abs(dy)
                
                # Stricter Thresholds to filter noise
                MOVE_THRESH = 8 
                
                # Dynamic height threshold (require significant lift)
                # Must lift at least 30% of body length to count as a throw
                min_lift_height = 50 # Default pixels
                if running_body_len.n > 5:
                    min_lift_height = running_body_len.mean * 0.3
                
                if throw_state == 0: # Ready / Down
                    # If moving UP significantly
                    if dy < -MOVE_THRESH:
                        throw_state = 1 # Going Up
                        throw_start_y = prev_wrist_y # Record start height
                        max_throw_velocity = 0
                        max_throw_angle = 0
                        max_ext_velocity = 0 # Velocity while arms are extended
                        
                elif throw_state == 1: # Going Up
                    # Track metrics
                    current_speed = abs(dy)
                    if current_speed > max_throw_velocity: max_throw_velocity = current_speed
                    if current_elbow_ang > max_throw_angle: max_throw_angle = current_elbow_ang
                    
                    # Track velocity specifically when arms are extending (Angle > 120)
                    # This distinguishes a throw (fast at end) from a press (slow at end)
                    if current_elbow_ang > 120:
                        if current_speed > max_ext_velocity: max_ext_velocity = current_speed

                    # If we stop moving up or start moving down (Top of throw)
                    if dy > MOVE_THRESH:
                        # Check total vertical distance traveled
                        total_lift = throw_start_y - wrist_y # Positive value
                        
                        # CRITERIA:
                        # 1. Lift > 30% body length (High enough)
                        # 2. Extension > 175 (Arms Extended)
                        # 3. Velocity AT EXTENSION > 8 (Fast *while* extended)
                        
                        is_high_enough = total_lift > min_lift_height
                        is_extended = max_throw_angle > 175
                        is_fast_finish = max_ext_velocity > 8
                        
                        if is_high_enough and is_extended and is_fast_finish:
                            throw_state = 2 # Released / Top
                            throw_count += 1
                            print(f"Valid Throw! (Lift:{total_lift:.0f}, ExtVel:{max_ext_velocity:.0f})")
                        else:
                            # False alarm (slow lift or partial rep)
                            throw_state = 0
                        
                elif throw_state == 2: # Coming Down
                    # Reset to Ready when hands are low enough (e.g., below shoulders)
                    # Or just if they move down significantly
                    if dy > MOVE_THRESH and wrist_y > shoulder[1]:
                        throw_state = 0
            
            prev_wrist_y = wrist_y

            # -------------------------
            # DRAW keypoints & simple skeleton
            # -------------------------
            for (x, y, conf) in kpts:
                if conf > 0:
                    cv2.circle(frame, (int(x), int(y)), 4, (0, 255, 0), -1)

    # -----------------------------
    # Compute scores from tracked stats
    # (these are "so far" values, get final ones on last frames)
    # -----------------------------
    if valid_frames > 0 and running_body_len.n > 0:
        body_len_mean = running_body_len.mean

        # ---- ROM Score (0–10) ----
        if min_wrist_y is not None and max_wrist_y is not None and body_len_mean > 0:
            # vertical travel: lower_y - higher_y
            rom_pixels = max_wrist_y - min_wrist_y
            rom_ratio = rom_pixels / body_len_mean   # relative to body length

            # full score when rom_ratio >= TARGET_ROM_RATIO
            rom_score = max(0.0, min(10.0, (rom_ratio / TARGET_ROM_RATIO) * 10.0))

        # ---- Lockout Score (0–10) ----
        if min_elbow_angle is not None:
            # Ideal lockout ~ 175–180 deg
            # 180 -> 10, 160 -> ~7, 140 -> ~4, <120 -> 0
            a = min(max(min_elbow_angle, 100.0), 180.0)
            lockout_score = (a - 120.0) / (180.0 - 120.0) * 10.0
            lockout_score = max(0.0, min(10.0, lockout_score))

        # ---- Bar Path Score (0–10) ----
        if running_bar_x.n > 1 and body_len_mean > 0:
            bar_std = running_bar_x.std
            bar_dev_ratio = bar_std / body_len_mean  # relative to body size

            # 0 drift -> 10 points, MAX_BAR_DEVIATION_RATIO -> 0
            if bar_dev_ratio <= MAX_BAR_DEVIATION_RATIO:
                bar_path_score = (1.0 - (bar_dev_ratio / MAX_BAR_DEVIATION_RATIO)) * 10.0
            else:
                bar_path_score = 0.0

        # ---- Torso Stability Score (0–10) ----
        # 0 deg lean -> 10, MAX_TORSO_LEAN_DEG -> 0
        if max_torso_angle <= MAX_TORSO_LEAN_DEG:
            torso_score = (1.0 - (max_torso_angle / MAX_TORSO_LEAN_DEG)) * 10.0
        else:
            torso_score = 0.0

        # ---- Overall Score (weighted average) ----
        # ROM 35%, Lockout 25%, Bar Path 20%, Torso 20%
        overall_score = (
            0.35 * rom_score +
            0.25 * lockout_score +
            0.20 * bar_path_score +
            0.20 * torso_score
        )

    # -----------------------------
    # Overlay scores on the frame
    # -----------------------------
    # cv2.rectangle(frame, (10, 10), (420, 160), (0, 0, 0), -1)  # background box

    def put(y, text):
        cv2.putText(
            frame, text, (20, y),
            cv2.FONT_HERSHEY_SIMPLEX, 1.0,
            (0, 255, 0), 2, cv2.LINE_AA
        )

    # put(35,  f"ROM Score       : {rom_score:4.1f} / 10")
    # put(60,  f"Lockout Score   : {lockout_score:4.1f} / 10")
    # put(85,  f"Bar Path Score  : {bar_path_score:4.1f} / 10")
    # put(110, f"Torso Score     : {torso_score:4.1f} / 10")
    # put(140, f"OVERALL Score   : {overall_score:4.1f} / 10")
    put(50, f"Valid Throws: {throw_count}")
    put(80, f"Elbow Angle: {current_elbow_ang:.0f}")
    put(110, f"Velocity: {current_speed:.0f}")

    out.write(frame)
    out.write(frame)
    frame_id += 1

# -----------------------------
# Cleanup
# -----------------------------
cap.release()
out.release()

print("========================================")
print(" Overhead Medicine Ball Press - Summary ")
print("========================================")
print(f"Valid pose frames    : {valid_frames}")
if valid_frames == 0:
    print("No valid frames detected. Scores not reliable.")
else:
    print(f"Average body length  : {running_body_len.mean:.1f} px")

    if min_wrist_y is not None and max_wrist_y is not None:
        rom_pixels = max_wrist_y - min_wrist_y
        print(f"Wrist vertical travel: {rom_pixels:.1f} px")

    print(f"Best (min) elbow ang : {min_elbow_angle if min_elbow_angle is not None else float('nan'):.1f} deg")
    print(f"Max torso lean       : {max_torso_angle:.1f} deg")
    print(f"Bar path std (x)     : {running_bar_x.std:.2f} px")

    print("----------------------------------------")
    print(f"ROM Score       : {rom_score:.1f} / 10")
    print(f"Lockout Score   : {lockout_score:.1f} / 10")
    print(f"Bar Path Score  : {bar_path_score:.1f} / 10")
    print(f"Torso Score     : {torso_score:.1f} / 10")
    print(f"OVERALL Score   : {overall_score:.1f} / 10")
print("----------------------------------------")
print(f"Annotated scored video saved to: {output_path}")
