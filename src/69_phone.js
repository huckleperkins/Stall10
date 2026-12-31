/* On the Phone page your player is reading it: a flip phone in the club color, held in the right hand and turned to the eyes */
const cell0 = new THREE.Group(); cell0.visible = false; scene.add(cell0);
const cellSkin = new THREE.MeshStandardMaterial({ color: '#ff4a2e', roughness: .34, metalness: .25 });
{ const dark = new THREE.MeshStandardMaterial({ color: '#141a2c', roughness: .5 }), keys = new THREE.MeshStandardMaterial({ color: '#dfe4f2', roughness: .6 }), glow = new THREE.MeshBasicMaterial({ color: '#bfe2ff' }), slab = (w, h, d, m, x, y, z, up = cell0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); up.add(q); q.castShadow = m === cellSkin; return q; };
  slab(.052, .092, .013, cellSkin, 0, -.05, 0); const lid = new THREE.Group(); lid.rotation.x = .38; cell0.add(lid); slab(.052, .092, .011, cellSkin, 0, .048, 0, lid); slab(.043, .06, .002, dark, 0, .052, .0062, lid); slab(.036, .05, .002, glow, 0, .052, .0072, lid); slab(.054, .012, .017, dark, 0, 0, 0); slab(.007, .035, .007, dark, .02, .108, -.002, lid);
  for (let i = 0; i < 12; i++) slab(.0115, .0085, .002, keys, (i % 3 - 1) * .0145, -.028 - Math.floor(i / 3) * .0145, .0072); }
const eye0 = new THREE.Vector3(), at0 = new THREE.Vector3();
function holdPhone() {                                        // called after your player has been posed
  const on = screen.open === 'phone' && !!model && model.act?.type === 'phone'; cell0.visible = on; if (!on) return; cellSkin.color.set(TEAMS[career?.team]?.color || '#ff4a2e');
  model.root.updateWorldMatrix(true, true); const s = model.root.children[0].scale.x; model.hand.parent.localToWorld(at0.set(0, -.095, 0)); model.bones[3].getWorldPosition(eye0); eye0.y += .1 * s; cell0.scale.setScalar(s * 1.25); cell0.position.copy(at0); cell0.position.y += .05 * s; cell0.lookAt(eye0);
}
