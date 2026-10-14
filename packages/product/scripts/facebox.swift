// Build: xcrun swiftc -O scripts/facebox.swift -o out/facebox  (ADR-005; tested 2026-10-11 on 10 frames of a real take).
// facebox <frame.png>… : one JSON line per frame with the biggest face box (pixels, top-left
// origin) found by Apple Vision, or {"file":…,"face":null}. take.mjs samples the take twice a
// second with this and derives the presenter window's crop from the median box.
import Vision
import AppKit

for path in CommandLine.arguments.dropFirst() {
  guard let img = NSImage(contentsOfFile: path), let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    print("{\"file\":\"\(path)\",\"error\":\"unreadable\"}"); continue
  }
  let req = VNDetectFaceRectanglesRequest()
  try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([req])
  let W = CGFloat(cg.width), H = CGFloat(cg.height)
  let faces = (req.results ?? []).sorted { $0.boundingBox.width > $1.boundingBox.width }
  if let f = faces.first {
    let b = f.boundingBox
    print("{\"file\":\"\(path)\",\"w\":\(Int(W)),\"h\":\(Int(H)),\"face\":{\"x\":\(Int(b.minX*W)),\"y\":\(Int((1-b.maxY)*H)),\"w\":\(Int(b.width*W)),\"h\":\(Int(b.height*H))}}")
  } else {
    print("{\"file\":\"\(path)\",\"w\":\(Int(W)),\"h\":\(Int(H)),\"face\":null}")
  }
}
