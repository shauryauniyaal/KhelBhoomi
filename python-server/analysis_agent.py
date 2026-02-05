import os
from langchain_openai import ChatOpenAI
from langchain_core.prompts import PromptTemplate
from langchain.chains import LLMChain

def analyze_performance(sport_name, inference_data, api_key):
    """
    Generates a coaching analysis for a specific sport based on inference data.

    Args:
        sport_name (str): The name of the sport (e.g., 'football_juggling', 'squat').
        inference_data (dict): Dictionary containing metrics like 'count', 'mistakes', etc.
        api_key (str): OpenAI API Key.

    Returns:
        str: The generated analysis text.
    """
    if not api_key:
        return "Analysis unavailable: API Key missing."

    try:
        llm = ChatOpenAI(temperature=0.7, openai_api_key=api_key, model="gpt-3.5-turbo")
    except Exception as e:
        return f"Error initializing LLM: {str(e)}"

    # Define templates for different sports
    templates = {
        "football_juggling": """
            You are a professional football coach. A player has just completed a juggling session.
            
            Performance Data:
            - Total Juggles: {count}
            
            Based on this, provide a short, specific analysis.
            - If count < 10: Focus on basics, keeping the eye on the ball, and using the laces.
            - If count 10-50: Good consistency. Suggest alternating feet and keeping the ball lower.
            - If count > 50: Excellent control. Suggest trying high-low combinations or smaller balls.
            
            Keep the tone encouraging but technical.
        """,
        "squat": """
            You are an expert strength and conditioning coach. A user just finished a set of squats.
            
            Performance Data:
            - Total Repetitions: {count}
            
            Provide feedback on the volume. Remind them that form is paramount:
            - Keep chest up.
            - Knees shouldn't cave in.
            - Depth should be at least parallel.
            
            Tailor the praise to the number of reps.
        """,
        "pushups": """
            You are a fitness instructor. A user just did pushups.
            
            Performance Data:
            - Total Repetitions: {count}
            
            Analyze their effort. Remind them to keep a straight back and full range of motion.
        """,
        "pullups": """
            You are a calisthenics expert. A user just did pullups.
            
            Performance Data:
            - Total Repetitions: {count}
            
            Pullups are hard! Praise the effort. Remind them to engage lats and avoid swinging.
        """,
        "plank": """
            You are a core strength specialist. A user just held a plank.
            
            Performance Data:
            - Duration/Status: {data}
            
            Emphasize the importance of a neutral spine and breathing.
        """,
        "default": """
            You are a sports performance analyst.
            
            Sport: {sport}
            Data: {data}
            
            Provide a brief, insightful analysis of this performance data, highlighting areas for improvement and strengths.
        """
    }

    # Select template
    template_str = templates.get(sport_name, templates["default"])
    
    # Create Prompt
    prompt = PromptTemplate.from_template(template_str)
    
    # Create Chain
    chain = prompt | llm

    # Prepare inputs
    inputs = {"sport": sport_name, "data": str(inference_data)}
    if isinstance(inference_data, dict):
        inputs.update(inference_data)
        # Ensure 'count' is present for templates that need it, defaulting to 0 or 'N/A'
        if "count" not in inputs:
            inputs["count"] = "N/A"

    try:
        response = chain.invoke(inputs)
        return response.content
    except Exception as e:
        return f"Error generating analysis: {str(e)}"

if __name__ == "__main__":
    # Test the script
    key = os.environ.get("OPENAI_API_KEY")
    if key:
        print(analyze_performance("football_juggling", {"count": 15}, key))
    else:
        print("Set OPENAI_API_KEY env var to test.")
