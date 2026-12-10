// PDF 의 모든 쪽을 PNG 로 바꾼다 (맥 기본 PDFKit). 사용: swift _build/pdf_to_png.swift 입력.pdf 출력폴더 [너비px]
import PDFKit
import AppKit
let a = CommandLine.arguments
guard a.count >= 3, let doc = PDFDocument(url: URL(fileURLWithPath: a[1])) else { print("열 수 없음"); exit(1) }
let w = a.count > 3 ? CGFloat(Double(a[3]) ?? 900) : 900
let name = URL(fileURLWithPath: a[1]).deletingPathExtension().lastPathComponent
for i in 0..<doc.pageCount {
  let p = doc.page(at: i)!
  let r = p.bounds(for: .mediaBox)
  let size = NSSize(width: w, height: w * r.height / r.width)
  let img = NSImage(size: size)
  img.lockFocus()
  NSColor.white.set(); NSRect(origin: .zero, size: size).fill()
  let ctx = NSGraphicsContext.current!.cgContext
  ctx.scaleBy(x: size.width / r.width, y: size.height / r.height)
  p.draw(with: .mediaBox, to: ctx)
  img.unlockFocus()
  let rep = NSBitmapImageRep(data: img.tiffRepresentation!)!
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(a[2])/\(name)-\(i + 1).png"))
}
print("\(name): \(doc.pageCount)쪽")
