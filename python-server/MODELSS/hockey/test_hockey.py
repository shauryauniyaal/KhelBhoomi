from ultralytics import YOLO
import cv2
import numpy as np
import datetime
import os
import supervision as sv

# Color mapping for different classes (supervision Color format - RGB) - Poppy vibrant colors
CLASS_COLORS = {
    'ball': sv.Color(255, 20, 147),      # Hot Pink
    'item': sv.Color(255, 20, 147),      # Hot Pink (same as ball)
    'player': sv.Color(0, 255, 255),     # Cyan
    'referee': sv.Color(255, 165, 0),    # Orange
    'goalkeeper': sv.Color(255, 0, 255), # Magenta
    'umpire': sv.Color(255, 105, 180),   # Pink variant
    'person': sv.Color(0, 255, 127),     # Spring Green
    'default': sv.Color(138, 43, 226)    # Blue Violet
}

def get_class_color(class_name):
    """Get color for a class, with fallback to default"""
    class_name_lower = class_name.lower()
    for key in CLASS_COLORS:
        if key in class_name_lower:
            return CLASS_COLORS[key]
    return CLASS_COLORS['default']

def process_hockey(video_path, output_path, player_model_path, ball_model_path):
    # Load TWO models - Player model and Ball model
    
    print("Loading models...")
    player_model = YOLO(player_model_path)
    ball_model = YOLO(ball_model_path)
    
    # Print classes to verify
    print("Player Model classes:", player_model.names)
    print("Ball Model classes:", ball_model.names)
    
    # Initialize Supervision annotators
    # Ball annotator - Triangle marker for ball
    ball_triangle_annotator = sv.TriangleAnnotator(
        color=sv.Color(255, 20, 147),  # Hot Pink
        base=20,
        height=15
    )
    
    # Player annotators - Ellipse for sporty look
    ellipse_annotator = sv.EllipseAnnotator(
        thickness=2,
        start_angle=-45,
        end_angle=235
    )
    
    # Box corner annotator for all detections
    box_annotator = sv.BoxCornerAnnotator(thickness=2)
    
    # Label annotator with bold text
    label_annotator = sv.LabelAnnotator(
        text_scale=0.6,
        text_thickness=2,  # Bold text
        text_padding=5
    )
    
    # Ball trail/trace annotator
    ball_trace_annotator = sv.TraceAnnotator(
        color=sv.Color(255, 20, 147),  # Hot Pink
        thickness=2,
        trace_length=30
    )
    
    # Initialize detection smoothers for stable detections
    ball_smoother = sv.DetectionsSmoother(length=5)  # Smooth ball over 5 frames
    player_smoother = sv.DetectionsSmoother(length=2)  # Smooth players over 3 frames
    
    cap = cv2.VideoCapture(video_path)
    
    if not cap.isOpened():
        print("Error: Could not open video.")
        return None

    # Get video properties
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)
    if fps == 0:
        fps = 30  # Default for webcam
    
    # Output video writer with timestamp
    try:
        fourcc = cv2.VideoWriter_fourcc(*'avc1')
        out = cv2.VideoWriter(output_path, fourcc, fps, (w, h))
    except:
        print("Warning: avc1 codec not found, falling back to mp4v")
        fourcc = cv2.VideoWriter_fourcc(*'mp4v')
        out = cv2.VideoWriter(output_path, fourcc, fps, (w, h))

    frame_count = 0
    
    # Frame skip settings for performance
    BALL_SKIP = 2      # Run ball detection every 2 frames
    PLAYER_SKIP = 5    # Run player detection every 5 frames
    
    # Cache for last detections (as Supervision Detections)
    last_ball_detections = None
    last_player_detections = None
    last_ball_results = None
    last_player_results = None
    
    print("Processing video... Press 'Q' to quit")
    
    while cap.isOpened():
        success, frame = cap.read()
        if not success:
            break

        frame_count += 1
        annotated_frame = frame.copy()
        
        # Run ball detection (every BALL_SKIP frames)
        if frame_count % BALL_SKIP == 0:
            ball_results = ball_model.track(frame, persist=True, verbose=False, conf=0.5)
            last_ball_results = ball_results
            last_ball_detections = sv.Detections.from_ultralytics(ball_results[0])
            if ball_results[0].boxes.id is not None:
                last_ball_detections.tracker_id = ball_results[0].boxes.id.cpu().numpy().astype(int)
                # Apply smoothing only when tracker_id is available
                last_ball_detections = ball_smoother.update_with_detections(last_ball_detections)
        
        # Run player detection (every PLAYER_SKIP frames)
        if frame_count % PLAYER_SKIP == 0:
            player_results = player_model.track(frame, persist=True, verbose=False, conf=0.5)
            last_player_results = player_results
            last_player_detections = sv.Detections.from_ultralytics(player_results[0])
            if player_results[0].boxes.id is not None:
                last_player_detections.tracker_id = player_results[0].boxes.id.cpu().numpy().astype(int)
                # Apply smoothing only when tracker_id is available
                last_player_detections = player_smoother.update_with_detections(last_player_detections)
        
        # Draw ball detections with triangle marker and trace
        if last_ball_detections is not None and len(last_ball_detections) > 0:
            # Draw ball trace (trail) - only if tracker_id is available
            if last_ball_detections.tracker_id is not None:
                annotated_frame = ball_trace_annotator.annotate(annotated_frame, last_ball_detections)
            # Draw triangle marker on ball
            annotated_frame = ball_triangle_annotator.annotate(annotated_frame, last_ball_detections)
            # Draw ball labels - always show as 'ball' with confidence
            ball_labels = [f"ball {conf:.2f}" for conf in last_ball_detections.confidence]
            annotated_frame = label_annotator.annotate(annotated_frame, last_ball_detections, labels=ball_labels)
        
        # Draw player detections with ellipse and box corners
        if last_player_detections is not None and len(last_player_detections) > 0:
            # Assign colors based on class
            colors = []
            for class_id in last_player_detections.class_id:
                class_name = player_model.names.get(class_id, "unknown")
                colors.append(get_class_color(class_name))
            
            # Draw ellipse at feet (sporty look)
            annotated_frame = ellipse_annotator.annotate(annotated_frame, last_player_detections)
            # Draw box corners
            annotated_frame = box_annotator.annotate(annotated_frame, last_player_detections)
            # Draw labels
            player_labels = [
                f"{player_model.names[class_id]} {conf:.2f}"
                for class_id, conf in zip(last_player_detections.class_id, last_player_detections.confidence)
            ]
            annotated_frame = label_annotator.annotate(annotated_frame, last_player_detections, labels=player_labels)
        
        # Draw frame counter and info
        overlay = annotated_frame.copy()
        cv2.rectangle(overlay, (10, 10), (250, 80), (0, 0, 0), -1)
        cv2.addWeighted(overlay, 0.6, annotated_frame, 0.4, 0, annotated_frame)
        
        cv2.putText(annotated_frame, f"Frame: {frame_count}", (20, 35), 
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        
        ball_count = len(last_ball_detections) if last_ball_detections is not None else 0
        player_count = len(last_player_detections) if last_player_detections is not None else 0
        total_detections = ball_count + player_count
        cv2.putText(annotated_frame, f"Detections: {total_detections}", (20, 65), 
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)

        # Write frame to output
        out.write(annotated_frame)
        
        # Display live video while processing
        # cv2.imshow("Hockey Detection", annotated_frame)
        # if cv2.waitKey(1) & 0xFF == ord("q"):
        #     print("Stopped by user")
        #     break

    cap.release()
    out.release()
    cv2.destroyAllWindows()
    
    print(f"\nProcessing complete!")
    print(f"Total frames processed: {frame_count}")
    print(f"Output saved to: {output_path}")
    return output_path

if __name__ == "__main__":
    pass
