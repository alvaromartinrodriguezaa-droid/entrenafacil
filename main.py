from flask import Flask, send_from_directory, send_file
import os

app = Flask(__name__, static_folder='.', static_url_path='')

@app.route('/')
def index():
    """Serve the main index.html"""
    return send_file('index.html')

# Explicit routes for main pages
@app.route('/train')
def train():
    return send_file('train.html')

@app.route('/routine')
def routine():
    return send_file('routine.html')

@app.route('/history')
def history():
    return send_file('history.html')

@app.route('/calendar')
def calendar():
    return send_file('calendar.html')

@app.route('/timer')
def timer():
    return send_file('timer.html')

@app.route('/<path:filename>')
def serve_static(filename):
    """Serve static files and handle SPA routing"""
    
    # Handle direct file requests
    if os.path.exists(filename):
        return send_from_directory('.', filename)
    
    # Handle HTML pages without extension
    if not '.' in os.path.basename(filename):
        html_file = f"{filename}.html"
        if os.path.exists(html_file):
            return send_file(html_file)
    
    # Service worker needs special headers
    if filename == 'service-worker.js':
        response = send_from_directory('.', 'service-worker.js')
        response.headers['Service-Worker-Allowed'] = '/'
        response.headers['Cache-Control'] = 'no-cache'
        return response
    
    # Manifest needs proper content type
    if filename == 'manifest.json':
        response = send_from_directory('.', 'manifest.json')
        response.headers['Content-Type'] = 'application/manifest+json'
        return response
    
    # Default file serving
    return send_from_directory('.', filename)

if __name__ == '__main__':
    # Para servidor de producción
    app.run(host='0.0.0.0', port=8080, debug=False)