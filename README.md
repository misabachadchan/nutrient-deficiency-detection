
🌱 Plant Nutrient Deficiency Detection System

A machine learning–powered web application that identifies nutrient deficiencies in plants using leaf images. The system leverages TensorFlow, Keras (DenseNet & VGG16), and Flask to deliver accurate predictions along with actionable fertilizer and remedy recommendations.

🚀 Key Features

1.AI-based Classification: Detects nutrient deficiencies from uploaded leaf images using pretrained CNN models.
2.Recommendation Engine: Provides fertilizers and remedies based on the detected deficiency.
3.User Dashboard: Displays total scans, last scan summary, and complete prediction history.
4.Lightweight Web UI: Clean and responsive interface built with HTML, CSS, and Flask templates.

🛠 Tech Stack

Machine Learning: TensorFlow, Keras (DenseNet121, VGG16), OpenCV
Backend: Python, Flask
Frontend: HTML, CSS, JavaScript
Others: NumPy, Pandas, Pillow, Scikit-learn

📁 Project Structure

NUTRIENT DEFICIENCY DETECTION/
│
├── api.py
├── archive/
│   ├── test/
│   ├── train/
│   └── val/
│
├── css/
│   ├── dashboard.css
│   ├── fertilizer-cards.css
│   └── history.css
│
├── js/
│   ├── auth.js
│   ├── common.js
│   ├── dashboard.js
│   └── history.js
│
├── static_uploads/
│
├── densetnet121_model.h5
├── users.json
├── history.json
├── styles.css
├── dashboard.html
├── history.html
├── contact.html
├── frontend.html
└── index.html


▶️ Running Locally
pip install -r requirements.txt
python app.py


📌 How It Works
1.User uploads a leaf image
2.Image is preprocessed using OpenCV
3.DenseNet/VGG16 model predicts deficiency
4.App displays remedy & fertilizer recommendations
5.Scan stored in history (with timestamp)

🌾 Example Deficiencies
1.Nitrogen
2.Phosphorus
3.Potassium



