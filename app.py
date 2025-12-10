from flask import Flask, request, jsonify, send_from_directory
import pickle
import os
import requests

try:
    import joblib
except Exception:
    joblib = None

app = Flask(__name__, static_folder='static', static_url_path='')

def load_obj(path):
    try:
        with open(path, 'rb') as f:
            return pickle.load(f)
    except Exception:
        if joblib is not None:
            return joblib.load(path)
        raise

MODEL_PATH = os.path.join(os.getcwd(), 'emotion_model.sav')
VECTORIZER_PATH = os.path.join(os.getcwd(), 'vectorizer.pkl')

model = load_obj(MODEL_PATH)
vectorizer = load_obj(VECTORIZER_PATH)

def emotion_to_query(emotion, text):
    e = (emotion or '').strip().lower()
    base = (text or '').strip()
    if e in ('joy', 'happy', 'happiness', 'delight'):
        return (base + ' uplifting positive psychology inspiration').strip()
    if e in ('sad', 'sadness', 'sorrow'):
        return (base + ' resilience grief healing hope').strip()
    if e in ('anger', 'angry', 'rage'):
        return (base + ' anger management mindfulness self control').strip()
    if e in ('fear', 'anxiety', 'worry'):
        return (base + ' courage anxiety cbt calm').strip()
    if e in ('love', 'affection'):
        return (base + ' relationships romance connection empathy').strip()
    if e in ('surprise', 'astonishment'):
        return (base + ' mystery thriller unexpected twists').strip()
    if e in ('disgust', 'aversion'):
        return (base + ' ethics moral philosophy society').strip()
    if e in ('neutral', 'calm'):
        return (base + ' popular non fiction well being').strip()
    return (base + ' recommended reading').strip()

@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/predict', methods=['POST'])
def predict():
    data = request.get_json(silent=True) or {}
    text = data.get('text', '').strip()
    if not text:
        return jsonify({'error': 'text is required'}), 400
    X = vectorizer.transform([text])
    try:
        pred = model.predict(X)[0]
    except Exception:
        pred = None
    probs = None
    try:
        proba = model.predict_proba(X)[0]
        if hasattr(model, 'classes_'):
            probs = sorted(list(zip(model.classes_, proba)), key=lambda x: x[1], reverse=True)
        else:
            probs = None
    except Exception:
        probs = None
    return jsonify({'prediction': pred, 'probabilities': probs})

@app.route('/books', methods=['POST'])
def books():
    data = request.get_json(silent=True) or {}
    emotion = data.get('emotion', '')
    text = data.get('text', '')
    q = emotion_to_query(emotion, text)
    url = 'https://www.googleapis.com/books/v1/volumes'
    params = {
        'q': q,
        'printType': 'books',
        'orderBy': 'relevance',
        'maxResults': 8,
    }
    key = os.environ.get('GOOGLE_BOOKS_API_KEY')
    if key:
        params['key'] = key
    try:
        r = requests.get(url, params=params, timeout=8)
        j = r.json()
        items = j.get('items', [])
        out = []
        for it in items:
            v = it.get('volumeInfo', {})
            img = v.get('imageLinks', {})
            out.append({
                'title': v.get('title'),
                'authors': v.get('authors', []),
                'description': v.get('description', ''),
                'thumbnail': img.get('thumbnail') or img.get('smallThumbnail'),
                'infoLink': v.get('infoLink'),
            })
        return jsonify({'items': out})
    except Exception:
        return jsonify({'items': []})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)
