import os
from flask import Flask
from dotenv import load_dotenv
from backend.models import db
from backend.controller import main

def create_app():
    # Load environment variables from .env
    load_dotenv()
    
    app = Flask(__name__)
    
    # Configure SQLite database
    basedir = os.path.abspath(os.path.dirname(__file__))
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'notes.db')
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    
    # Initialize SQLAlchemy with app
    db.init_app(app)
    
    # Register routes
    app.register_blueprint(main)
    
    # Create database tables if they don't exist
    with app.app_context():
        db.create_all()
        
    return app

if __name__ == '__main__':
    app = create_app()
    app.run(debug=True)
