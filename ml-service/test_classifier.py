#!/usr/bin/env python3
"""
Quick test script for the hybrid transformer classifier.
Usage: python3 test_classifier.py <image_path>
"""
import sys
import json
from transformer_classifier import classify_transformer_image_file

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python3 test_classifier.py <image_path>")
        print("Example: python3 test_classifier.py test_pt_drawing.jpg")
        sys.exit(1)
    
    image_path = sys.argv[1]
    print(f"\n🔍 Testing classifier on: {image_path}\n")
    
    try:
        result = classify_transformer_image_file(image_path)
        
        print(f"✅ Classification Result:")
        print(f"   Type: {result.type}")
        print(f"   Confidence: {result.confidence:.2%}")
        print(f"   Reason: {result.reason}")
        print(f"\n📊 Scores:")
        print(f"   PT Score: {result.scores.get('PT', 0):.2f}")
        print(f"   CT Score: {result.scores.get('CT', 0):.2f}")
        
        if result.debug:
            print(f"\n🔬 Debug Info:")
            print(f"   Warnings: {result.debug.get('warnings', [])}")
            print(f"   Auto-rotated: {result.debug.get('auto_rotated', False)}")
            print(f"   Visual fallback used: {result.debug.get('visual_fallback_used', False)}")
            print(f"   Regions OCR'd: {len(result.debug.get('regions_ocr', {}))}")
            
            # Show which region triggered the result
            regions = result.debug.get('regions_ocr', {})
            for region_name, ocr_text in regions.items():
                if ocr_text:
                    preview = ocr_text[:100].replace('\n', ' ')
                    print(f"   {region_name}: {preview}...")
    
    except FileNotFoundError:
        print(f"❌ Error: Image file not found: {image_path}")
        sys.exit(1)
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        sys.exit(1)
