// Build: xcrun swiftc -O scripts/gaze.swift -o out/gaze
// gaze <video> : one JSON line per frame, where Mustafa is looking, from Apple Vision face landmarks (on-device).
//
// He reads from a teleprompter, and a cut that holds a few frames past his last word shows his eyes leaving
// the lens for the script (2026-10-12: "at the end of the cut, I look at the screen, which essentially shows
// the user that I'm reading from a teleprompter"). aroll.mjs ends and starts each piece where his eyes are on
// the lens, from this.
//
// Per frame: n, the face box (pixels, top-left origin), head yaw/pitch/roll (radians), and per eye the pupil's
// position inside the eye contour's box (0..1 each way, x left→right in the image, y top→bottom) and how open
// the eye is (contour height / width). Frames are read in order with AVAssetReader, so n is the frame number
// aroll.mjs selects on (the take is 30 fps CFR after ingest).
import AVFoundation
import Vision

guard CommandLine.arguments.count == 2 else { FileHandle.standardError.write("usage: gaze <video>\n".data(using: .utf8)!); exit(1) }
let asset = AVURLAsset(url: URL(fileURLWithPath: CommandLine.arguments[1]))
let track = asset.tracks(withMediaType: .video)[0]
let reader = try! AVAssetReader(asset: asset)
let output = AVAssetReaderTrackOutput(track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarFullRange])
output.alwaysCopiesSampleData = false
reader.add(output)
reader.startReading()

func r(_ v: CGFloat) -> String { String(format: "%.4f", Double(v)) }

/// Pupil inside the eye contour's bounding box, and the contour's height / width (≈0 when the eye is shut).
func eye(_ contour: VNFaceLandmarkRegion2D?, _ pupil: VNFaceLandmarkRegion2D?) -> String {
  guard let c = contour?.normalizedPoints, c.count > 2, let p = pupil?.normalizedPoints.first else { return "null" }
  let xs = c.map { $0.x }, ys = c.map { $0.y }
  let minX = xs.min()!, maxX = xs.max()!, minY = ys.min()!, maxY = ys.max()!
  let w = maxX - minX, h = maxY - minY
  guard w > 0, h > 0 else { return "null" }
  // Landmark points are in the face box with a bottom-left origin; flip y so 0 is the top of the eye.
  return "{\"px\":\(r((p.x - minX) / w)),\"py\":\(r((maxY - p.y) / h)),\"open\":\(r(h / w))}"
}

var n = 0
while let sample = output.copyNextSampleBuffer() {
  defer { n += 1 }
  guard let buf = CMSampleBufferGetImageBuffer(sample) else { print("{\"n\":\(n),\"face\":null}"); continue }
  let W = CGFloat(CVPixelBufferGetWidth(buf)), H = CGFloat(CVPixelBufferGetHeight(buf))
  let req = VNDetectFaceLandmarksRequest()
  try? VNImageRequestHandler(cvPixelBuffer: buf, options: [:]).perform([req])
  guard let f = (req.results ?? []).max(by: { $0.boundingBox.width < $1.boundingBox.width }) else { print("{\"n\":\(n),\"face\":null}"); continue }
  let b = f.boundingBox
  let lm = f.landmarks
  let head = "\"yaw\":\(r(CGFloat(f.yaw?.doubleValue ?? .nan))),\"pitch\":\(r(CGFloat(f.pitch?.doubleValue ?? .nan))),\"roll\":\(r(CGFloat(f.roll?.doubleValue ?? .nan)))"
  print("{\"n\":\(n),\"face\":{\"x\":\(Int(b.minX * W)),\"y\":\(Int((1 - b.maxY) * H)),\"w\":\(Int(b.width * W)),\"h\":\(Int(b.height * H))},\(head),\"left\":\(eye(lm?.leftEye, lm?.leftPupil)),\"right\":\(eye(lm?.rightEye, lm?.rightPupil))}")
}
if reader.status == .failed { FileHandle.standardError.write("read failed: \(String(describing: reader.error))\n".data(using: .utf8)!); exit(2) }
