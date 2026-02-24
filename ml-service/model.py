"""
ML Model Training Script for Instrument Transformer Error Prediction
This script trains a Random Forest model to predict phase and ratio errors
"""

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.multioutput import MultiOutputRegressor
import joblib
import warnings
warnings.filterwarnings('ignore')

# Generate synthetic training data for demonstration
# In production, use actual historical transformer data
np.random.seed(42)

def generate_training_data(n_samples=1000):
    """Generate synthetic training data for CT and PT transformers"""
    data = []
    
    for _ in range(n_samples):
        # Randomly choose CT or PT
        is_ct = np.random.choice([True, False])
        
        if is_ct:
            # Current Transformer parameters
            primary_current = np.random.uniform(50, 2000)  # Amperes
            secondary_current = np.random.uniform(1, 10)   # Amperes
            burden = np.random.uniform(0.5, 30)            # VA
            accuracy_class = np.random.choice(['0.1', '0.2', '0.5', '1.0'])
            frequency = np.random.choice([50, 60])
            turns_ratio = primary_current / secondary_current
            
            # Core material encoding
            core_material = np.random.choice(['Silicon Steel', 'Amorphous', 'Nanocrystalline'])
            core_material_map = {'Silicon Steel': 0, 'Amorphous': 1, 'Nanocrystalline': 2}
            core_material_encoded = core_material_map[core_material]
            
            # Calculate approximate errors based on physics
            ratio_error = (np.random.normal(0, 0.3) + 
                          (burden / 100) * 0.1 + 
                          (1 / float(accuracy_class)) * 0.2)
            phase_error = (np.random.normal(0, 0.1) + 
                          (burden / 100) * 0.05 + 
                          (1 / float(accuracy_class)) * 0.1)
            
            data.append({
                'type': 'CT',
                'primary_current': primary_current,
                'secondary_current': secondary_current,
                'burden': burden,
                'accuracy_class': float(accuracy_class),
                'frequency': frequency,
                'turns_ratio': turns_ratio,
                'core_material': core_material_encoded,
                'phase_error': phase_error,
                'ratio_error': ratio_error
            })
        else:
            # Potential Transformer parameters
            primary_voltage = np.random.uniform(1000, 50000)  # Volts
            secondary_voltage = np.random.uniform(100, 500)   # Volts
            burden = np.random.uniform(0.5, 30)               # VA
            accuracy_class = np.random.choice(['0.1', '0.2', '0.5', '1.0'])
            frequency = np.random.choice([50, 60])
            turns_ratio = primary_voltage / secondary_voltage
            
            # Insulation type encoding
            insulation_type = np.random.choice(['Oil', 'Epoxy', 'SF6', 'Air'])
            insulation_map = {'Oil': 0, 'Epoxy': 1, 'SF6': 2, 'Air': 3}
            insulation_encoded = insulation_map[insulation_type]
            
            # Calculate approximate errors
            ratio_error = (np.random.normal(0, 0.25) + 
                          (burden / 100) * 0.08 + 
                          (1 / float(accuracy_class)) * 0.15)
            phase_error = (np.random.normal(0, 0.08) + 
                          (burden / 100) * 0.04 + 
                          (1 / float(accuracy_class)) * 0.08)
            
            data.append({
                'type': 'PT',
                'primary_voltage': primary_voltage,
                'secondary_voltage': secondary_voltage,
                'burden': burden,
                'accuracy_class': float(accuracy_class),
                'frequency': frequency,
                'turns_ratio': turns_ratio,
                'insulation_type': insulation_encoded,
                'phase_error': phase_error,
                'ratio_error': ratio_error
            })
    
    return pd.DataFrame(data)

def train_model():
    """Train the ML model and save it"""
    print("Generating training data...")
    df = generate_training_data(1000)
    
    print(f"Generated {len(df)} samples")
    print(f"CT samples: {len(df[df['type'] == 'CT'])}")
    print(f"PT samples: {len(df[df['type'] == 'PT'])}")
    
    # Prepare features based on transformer type
    def prepare_features(row):
        if row['type'] == 'CT':
            return [
                row['primary_current'],
                row['secondary_current'],
                row['burden'],
                row['accuracy_class'],
                row['frequency'],
                row['turns_ratio'],
                row['core_material']
            ]
        else:
            return [
                row['primary_voltage'],
                row['secondary_voltage'],
                row['burden'],
                row['accuracy_class'],
                row['frequency'],
                row['turns_ratio'],
                row['insulation_type']
            ]
    
    X = np.array([prepare_features(row) for _, row in df.iterrows()])
    y = df[['phase_error', 'ratio_error']].values
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    
    # Scale features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    # Train model
    print("Training Random Forest model...")
    model = MultiOutputRegressor(
        RandomForestRegressor(
            n_estimators=100,
            max_depth=15,
            min_samples_split=5,
            min_samples_leaf=2,
            random_state=42,
            n_jobs=-1
        )
    )
    
    model.fit(X_train_scaled, y_train)
    
    # Evaluate
    train_score = model.score(X_train_scaled, y_train)
    test_score = model.score(X_test_scaled, y_test)
    
    print(f"Training R² Score: {train_score:.4f}")
    print(f"Testing R² Score: {test_score:.4f}")
    
    # Save model and scaler
    joblib.dump(model, 'model.pkl')
    joblib.dump(scaler, 'scaler.pkl')
    
    # Save metadata
    metadata = {
        'transformer_types': ['CT', 'PT'],
        'ct_features': ['primary_current', 'secondary_current', 'burden', 
                       'accuracy_class', 'frequency', 'turns_ratio', 'core_material'],
        'pt_features': ['primary_voltage', 'secondary_voltage', 'burden',
                       'accuracy_class', 'frequency', 'turns_ratio', 'insulation_type'],
        'output_features': ['phase_error', 'ratio_error'],
        'core_material_mapping': {'Silicon Steel': 0, 'Amorphous': 1, 'Nanocrystalline': 2},
        'insulation_mapping': {'Oil': 0, 'Epoxy': 1, 'SF6': 2, 'Air': 3}
    }
    joblib.dump(metadata, 'metadata.pkl')
    
    print("Model saved as model.pkl")
    print("Scaler saved as scaler.pkl")
    print("Metadata saved as metadata.pkl")
    
    return model, scaler

if __name__ == "__main__":
    train_model()

