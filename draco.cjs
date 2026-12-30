const fs = require('fs');
const gltfPipeline = require('gltf-pipeline');
const buf = fs.readFileSync('/tmp/full_body.glb');
gltfPipeline.processGlb(buf, { dracoOptions: { compressionLevel: 7 } })
  .then((res) => {
    fs.writeFileSync('/tmp/full_body.draco.glb', res.glb);
    console.log('draco MB', (res.glb.length / 1048576).toFixed(1));
  })
  .catch((e) => console.log('ERR', e.message));
