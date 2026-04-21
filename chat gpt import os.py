import os
import requests
import re
from dotenv import load_dotenv
from flask import Flask, request, jsonify
from flask_cors import CORS
from langdetect import detect
from aixplain.factories import ModelFactory, AgentFactory

# Load environment variables
load_dotenv()

TEAM_API_KEY = os.getenv("TEAM_API_KEY")
GOOGLE_MAPS_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY")

# Set API key for aiXplain SDK
os.environ["TEAM_API_KEY"] = TEAM_API_KEY

# Load AI models
doc_model = ModelFactory.get(os.getenv("DOC_MODEL_ID"))
summ_model = ModelFactory.get(os.getenv("SUMM_MODEL_ID"))
news_model = ModelFactory.get(os.getenv("NEWS_MODEL_ID"))
main_agent = AgentFactory.get(os.getenv("AGENT_MODEL_ID"))

# Initialize Flask
app = Flask(__name__)
CORS(app)


# Utility function to clean text output
def clean_text(text):
    return re.sub(r"\n{2,}", "\n\n", str(text)).strip()


# =========================
# HEALTH ADVICE ENDPOINT
# =========================
@app.route("/ask", methods=["POST"])
def ask():
    try:
        data = request.json
        question = data.get("question")

        if not question:
            return jsonify({"error": "No question provided"}), 400

        language = detect(question)

        agent_response = main_agent.run(
            f"{question}. Respond in {language}"
        )

        answer = agent_response["data"]["output"]

        summary = summ_model.run({
            "question": question,
            "response": answer,
            "language": language
        })["data"]

        return jsonify({
            "response": clean_text(answer),
            "summary": clean_text(summary)
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# =========================
# DOCTOR SEARCH ENDPOINT
# =========================
@app.route("/doctors", methods=["POST"])
def doctors():
    try:
        data = request.json
        condition = data.get("condition")
        location = data.get("location")

        if not condition or not location:
            return jsonify({"error": "Condition and location required"}), 400

        doctors = doc_model.run({
            "condition": condition,
            "location": location
        })

        return jsonify({"doctors": clean_text(doctors.data)})

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# =========================
# HEALTHCARE NEWS ENDPOINT
# =========================
@app.route("/news", methods=["POST"])
def news():
    try:
        data = request.json
        language = data.get("language")

        if not language:
            return jsonify({"error": "Language required"}), 400

        news_response = news_model.run({
            "language": language
        })

        return jsonify({"news": clean_text(news_response.data)})

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# =========================
# NEAREST HEALTH CENTERS
# =========================
@app.route("/health-centers", methods=["POST"])
def health_centers():
    try:
        data = request.json
        latitude = data.get("latitude")
        longitude = data.get("longitude")

        if not latitude or not longitude:
            return jsonify({"error": "Latitude and longitude required"}), 400

        url = (
            f"https://maps.googleapis.com/maps/api/place/nearbysearch/json"
            f"?location={latitude},{longitude}"
            f"&radius=5000"
            f"&type=hospital"
            f"&key={GOOGLE_MAPS_API_KEY}"
        )

        response = requests.get(url).json()

        results = response.get("results", [])

        hospitals = []

        for place in results[:5]:
            hospitals.append({
                "name": place.get("name"),
                "address": place.get("vicinity"),
                "location": place.get("geometry", {}).get("location")
            })

        return jsonify({"nearest_health_centers": hospitals})

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# =========================
# SERVER START
# =========================
if __name__ == "__main__":
    app.run(debug=True, port=5000)