// Apple Object Capture (macOS 12+): swift tools/photogrammetry.swift <images dir> <output dir> [preview|reduced|medium|full|raw]
// Called by tools/video_to_3d.py --backend apple. Writes an OBJ with textures into <output dir>.
import Foundation
import RealityKit

let args = CommandLine.arguments
guard args.count >= 3 else { print("usage: photogrammetry.swift <images> <output dir> [detail]"); exit(2) }
let input = URL(fileURLWithPath: args[1], isDirectory: true)
let output = URL(fileURLWithPath: args[2], isDirectory: true)
let detail: PhotogrammetrySession.Request.Detail = {
  switch args.count > 3 ? args[3] : "medium" {
  case "preview": return .preview
  case "reduced": return .reduced
  case "full": return .full
  case "raw": return .raw
  default: return .medium
  }
}()
var config = PhotogrammetrySession.Configuration()
config.sampleOrdering = .sequential   // frames come from a video
config.featureSensitivity = .high
let session = try PhotogrammetrySession(input: input, configuration: config)
Task {
  for try await out in session.outputs {
    switch out {
    case .requestProgress(_, let f): print(String(format: "progress %.0f%%", f * 100)); fflush(stdout)
    case .requestComplete(_, let r): if case .modelFile(let url) = r { print("wrote \(url.path)") }
    case .requestError(_, let e): print("error: \(e)"); exit(1)
    case .processingComplete: exit(0)
    default: break
    }
  }
}
try session.process(requests: [.modelFile(url: output, detail: detail)])
RunLoop.main.run()
