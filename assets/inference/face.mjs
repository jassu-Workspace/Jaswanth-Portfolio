// Single-portrait demo adapted from VeilSight's YuNet preprocessing and box decoder.
// The supplied portrait contains one face, so keep the highest-scoring box only.
import * as ort from "./ort.wasm.min.mjs";
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL("./", import.meta.url).href;

const side = 640;
function bestFace(outputs) {
  let best = null;
  for (const stride of [8, 16, 32]) {
    const classes = outputs["cls_" + stride].data;
    const objects = outputs["obj_" + stride].data;
    const boxes = outputs["bbox_" + stride].data;
    const columns = side / stride;
    for (let i = 0; i < classes.length; i++) {
      const score = Math.sqrt(classes[i] * objects[i]);
      if (!Number.isFinite(score) || score < (best?.score ?? 0.6)) continue;
      const cx = ((i % columns) + boxes[4 * i]) * stride;
      const cy = (Math.floor(i / columns) + boxes[4 * i + 1]) * stride;
      const w = Math.exp(boxes[4 * i + 2]) * stride;
      const h = Math.exp(boxes[4 * i + 3]) * stride;
      if ([cx, cy, w, h].every(Number.isFinite) && w > 0 && h > 0)
        best = { x: cx - w * 0.6, y: cy - h * 0.6, w: w * 1.2, h: h * 1.2, score };
    }
  }
  return best;
}
export async function maskPortrait(image, canvas) {
  await image.decode();
  const source = document.createElement("canvas");
  source.width = source.height = side;
  const ctx = source.getContext("2d");
  const width = Math.round((side * image.naturalWidth) / image.naturalHeight);
  ctx.drawImage(image, 0, 0, width, side);
  const pixels = ctx.getImageData(0, 0, side, side).data;
  const plane = side * side;
  const data = new Float32Array(3 * plane);
  for (let j = 0; j < plane; j++) {
    data[j] = pixels[4 * j + 2];
    data[j + plane] = pixels[4 * j + 1];
    data[j + 2 * plane] = pixels[4 * j];
  }
  const session = await ort.InferenceSession.create(new URL("yunet.onnx", import.meta.url).href, {
    executionProviders: ["wasm"],
  });
  try {
    const input = new ort.Tensor("float32", data, [1, 3, side, side]);
    const start = performance.now();
    const outputs = await session.run({ [session.inputNames[0]]: input });
    const elapsed = Math.round(performance.now() - start);
    const face = bestFace(outputs);
    if (!face) throw new Error("No face detected");
    canvas.width = width;
    canvas.height = side;
    const output = canvas.getContext("2d");
    output.drawImage(source, 0, 0);
    output.fillStyle = "#203227";
    output.fillRect(face.x, face.y, face.w, face.h);
    output.fillStyle = "#f6f0e4";
    output.font = "18px monospace";
    output.textAlign = "center";
    output.fillText("FACE MASKED", face.x + face.w / 2, face.y + face.h / 2);
    return elapsed;
  } finally {
    await session.release();
  }
}
