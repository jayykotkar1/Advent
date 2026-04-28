import trimesh
DEFAULTS={'height_mm':800,'width_mm':300,'depth_mm':300,'bushing_height_mm':350,'bushing_diameter_mm':70,'terminal_height_mm':60,'terminal_diameter_mm':30,'base_thickness_mm':20}
def build_ct_model(dims, output_path):
    d={**DEFAULTS, **{k:v for k,v in (dims or {}).items() if v is not None}}; s=0.001; scene=trimesh.Scene()
    tank=trimesh.creation.cylinder(radius=(d['width_mm']/2)*s,height=d['height_mm']*s,sections=32); scene.add_geometry(tank,transform=trimesh.transformations.translation_matrix([0,0,d['height_mm']*s/2]))
    scene.export(output_path); return {'method':'trimesh','dimensions_used':d}
