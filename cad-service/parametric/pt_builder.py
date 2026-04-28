import trimesh
DEFAULTS={'height_mm':900,'width_mm':350,'depth_mm':350}
def build_pt_model(dims, output_path):
    d={**DEFAULTS, **{k:v for k,v in (dims or {}).items() if v is not None}}; s=0.001; scene=trimesh.Scene()
    body=trimesh.creation.cylinder(radius=(d['width_mm']/2)*s,height=d['height_mm']*s,sections=32); scene.add_geometry(body,transform=trimesh.transformations.translation_matrix([0,0,d['height_mm']*s/2]))
    scene.export(output_path); return {'method':'trimesh','dimensions_used':d}
