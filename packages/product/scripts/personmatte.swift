// Build: xcrun swiftc -O scripts/personmatte.swift -o out/personmatte  (ADR-005; tested 2026-10-11 on one frame).
// Video version (not built): run per frame, then ffmpeg the PNGs to a VP9 WebM with alpha.
// personmatte <in.png> <out-rgba.png> : cut the person out with Apple Vision (on-device).
import Vision
import AppKit
import CoreImage

let args = CommandLine.arguments
guard args.count == 3, let img = NSImage(contentsOfFile: args[1]),
      let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { fputs("usage: personmatte in out\n", stderr); exit(1) }
let req = VNGeneratePersonSegmentationRequest()
req.qualityLevel = .accurate
req.outputPixelFormat = kCVPixelFormatType_OneComponent8
try VNImageRequestHandler(cgImage: cg, options: [:]).perform([req])
guard let mask = req.results?.first?.pixelBuffer else { fputs("no mask\n", stderr); exit(2) }
let ctx = CIContext()
let src = CIImage(cgImage: cg)
var m = CIImage(cvPixelBuffer: mask)
m = m.transformed(by: CGAffineTransform(scaleX: src.extent.width / m.extent.width, y: src.extent.height / m.extent.height))
let blend = CIFilter(name: "CIBlendWithMask")!
blend.setValue(src, forKey: kCIInputImageKey)
blend.setValue(CIImage(color: .clear).cropped(to: src.extent), forKey: kCIInputBackgroundImageKey)
blend.setValue(m, forKey: kCIInputMaskImageKey)
let out = blend.outputImage!
let rep = NSBitmapImageRep(ciImage: out)
try rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: args[2]))
print("ok", Int(src.extent.width), "x", Int(src.extent.height))
