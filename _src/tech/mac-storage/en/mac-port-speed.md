---
날짜: 2026-12-28
제목: Plug your SSD into the back of the Mac mini: the front ports stop at 10Gb/s
요약: The enclosure may be fine. Apple's tech specs list the two front USB-C ports on the current Mac mini at up to 10Gb/s.
그림: mac-storage-mini-ports-en.png
---

You paid for a 40Gbps SSD enclosure, plugged it into the front of your new Mac mini because that's the side you can reach, and it copies files like the old drive it replaced.

The enclosure may be fine. Apple's tech specs list the two front USB-C ports on the current Mac mini at up to 10Gb/s. The three ports on the back run at up to 40Gb/s on the M6 model and up to 120Gb/s on the M5 Pro. The plug fits all five.

![Mac mini M6: back ports 40Gb/s, front ports 10Gb/s](mac-storage-mini-ports-en.png)

So check the port before you shop. The right enclosure for one Mac is wasted money on another.

## What a 40Gbps enclosure gives you in practice

Divide 40Gbps by 8 and you get 5,000 MB/s. We make DiskOne, a Mac app that tests drives, and on December 9, 2026 we measured a 2TB Seagate FireCuda 520 in a Thunderbolt 3 enclosure. Writing and then reading 100GB gave us 2,403 MB/s write and 2,952 MB/s read.

![DiskOne speed test: 2,403 MB/s write, 2,952 MB/s read](mac-storage-diskone-speed.png)

*DiskOne in Korean. 쓰기 = write, 읽기 = read, 이 연결의 한도 = this connection's limit (about 3,000 MB/s).*

That drive was connected at 40Gbps, and DiskOne puts the working limit of a 40Gbps link at about 3,000 MB/s. Reads came close to it. For a 10Gbps link the app shows about 1,050 MB/s, so the same enclosure in a front port has roughly a third of the room.

We ran this on a Mac we own, a MacBook Pro with M3 Max, which is no longer in Apple's lineup. Treat it as one real example. A new Mac may give you different numbers, so test your own setup.

## Every Mac Apple sells now, port by port

Checked on Apple's tech specs pages on December 26, 2026. These are Apple's maximum figures, and the table covers only the ports you'd use for an SSD.

| Mac | Ports | Maximum speed | Storage options |
|---|---|---|---|
| MacBook Neo | 2 USB-C | One at 10Gb/s, one at 480Mb/s | 256GB or 512GB |
| MacBook Air 13" and 15" (M5) | 2 Thunderbolt 4 | 40Gb/s | 512GB to 4TB |
| MacBook Pro 14" (M6) | 3 Thunderbolt 4 | 40Gb/s | 1TB to 4TB |
| MacBook Pro 14" and 16" (M5 Pro, M5 Max) | 3 Thunderbolt 5 | 120Gb/s | M5 Pro: 1TB to 4TB<br>M5 Max: 2TB to 8TB |
| MacBook Pro 14" and 16" with PROLED XDR Display (M5 Pro, M5 Max) | 3 Thunderbolt 5 | 120Gb/s | M5 Pro: 1TB to 4TB<br>M5 Max: 2TB to 16TB |
| iMac (M6, 10-core CPU) | 2 Thunderbolt / USB 4 | 40Gb/s | 256GB to 1TB |
| iMac (M6, 12-core CPU) | 4 Thunderbolt 4 | 40Gb/s | 256GB to 2TB |
| Mac mini (M6) | Back: 3 Thunderbolt 4<br>Front: 2 USB-C | Back: 40Gb/s<br>Front: 10Gb/s | 256GB to 2TB |
| Mac mini (M5 Pro) | Back: 3 Thunderbolt 5<br>Front: 2 USB-C | Back: 120Gb/s<br>Front: 10Gb/s | 512GB to 8TB |
| Mac Studio (M5 Max) | Back: 4 Thunderbolt 5, 2 USB-A<br>Front: 2 USB-C | Back: 120Gb/s, USB-A 5Gb/s<br>Front: 10Gb/s | 512GB to 8TB |
| Mac Studio (M5 Ultra) | Back: 4 Thunderbolt 5, 2 USB-A<br>Front: 2 Thunderbolt 5 | Back: 120Gb/s, USB-A 5Gb/s<br>Front: 120Gb/s | 1TB to 16TB |

![Current Macs grouped by port speed](mac-storage-port-speeds-en.png)

MacBook Neo owners have their own version of the front-port problem. Its two USB-C ports sit side by side on the left edge. Face that edge and the left port is the 10Gb/s one. The right port is USB 2, so save it for the charger.

## How to read the enclosure's box

Look for the number in front of "Gbps." The USB-IF, the group behind the USB standard, tells makers to state it clearly, and it means the same as Apple's "Gb/s."

- **USB 10Gbps (also sold as USB 3.2 Gen 2)** suits the MacBook Neo's fast port and the front of a Mac mini or an M5 Max Mac Studio. It also works in the faster ports, at 10Gbps.
- **USB 20Gbps (USB 3.2 Gen 2x2)** has no matching line in Apple's specs. The USB-IF's guidelines say USB 3.2 gear runs at the fastest speed both ends share. Going by those two sources, treat it as a 10Gbps drive on a Mac and compare it on price with 10Gbps models.
- **USB 40Gbps, USB4 40Gbps, Thunderbolt 3 or Thunderbolt 4** matches the MacBook Air, the M6 MacBook Pro, the iMac and the back of the M6 Mac mini.
- **Thunderbolt 5** is for the Macs with Thunderbolt 5 ports.

If the box says only "USB4," ask the seller for the number, because USB4 products come in 20, 40 and 80Gbps versions. If it says only "Thunderbolt," confirm that it also works over plain USB before you buy it for a MacBook Neo, which has no Thunderbolt port.

The cable has a number too. Apple says its USB-C Charge Cable carries data at up to 480Mbps. Use the cable that came with the enclosure, or one with the speed printed on it.

## Do you need Thunderbolt 5?

Only if your Mac has the port and you move very large files often enough to notice. Intel's technical brief gives Thunderbolt 5 as 80Gbps in each direction, with 120Gbps reserved for heavy display use, so plan an SSD purchase around 80.

One detail is easy to miss on the M5 Pro Mac mini. Apple lists its back ports at 120Gb/s for Thunderbolt 5 and 40Gb/s for USB 4. To go past 40 on that Mac, buy an enclosure labeled Thunderbolt 5.

## Bigger internal storage or an external SSD?

Open System Settings, then General, then Storage on the Mac you use now. Subtract the photo and video libraries you could keep on an external drive, which is a move Apple's own support page suggests when a Mac runs low on space. Keep apps, current projects and anything you need on the road inside the Mac, then buy one size up from that total.

The MacBook Neo stops at 512GB. If you'd work from an external SSD every day, price a MacBook Air next to it, because the Air's ports are listed at four times the speed of the Neo's faster one.

## Three things to check once it's plugged in

You can do all three in DiskOne. The screenshots are from the same FireCuda and the same M3 Max MacBook Pro.

**1. The link speed.** Open Info, then Ports. Each port shows what is connected and at how many Gbps. Our FireCuda showed up as "Thunderbolt 3" at 40Gbps. The number is the part to read. If a 40Gbps enclosure shows 10Gbps, move it to a faster port and then try another cable.

![DiskOne port map with the FireCuda connected at 40Gbps](mac-storage-diskone-ports.png)

*포트 = ports, 전원 = power, 비어 있음 = empty, 연결됨 (저장 장치 아님) = connected (not a storage device).*

**2. Read and write speed.** Run a test in Bench. It writes a temporary file to the SSD, reads it back and deletes it. Writing uses a little of the drive's life, so for a routine check choose the Quick button (5GB) instead of Standard (20GB), which is selected when you open the app. Compare the result with the connection limit on the same screen, and use the same test size each time you change a cable or port. Plug straight into the Mac for the first test, since a hub can slow things down.

**3. What the SSD says about itself.** Diagnose shows the life left, power-on time and temperature the drive has recorded. Ours is well used: 58% life left, 17,535 hours, and 46°C against a warning level of 90°C. DiskOne rated it "Needs a look." If an SSD sold as new shows thousands of hours, ask the seller why.

![DiskOne diagnosis: 58% life left, 46°C, Thunderbolt 3 40Gbps](mac-storage-diskone-health.png)

*남은 수명 = life left, 확인이 필요해요 = needs a look, 사용 시간 = power-on time, 온도 = temperature, 경고 기준 = warning level, 연결 방식 = connection.*

Life and temperature come from NVMe SSDs, and only when the enclosure passes them through. If DiskOne says "Can't read," don't assume the SSD is failing. Before you order an enclosure, ask the seller whether SSD health data shows up on a Mac.

If you're still choosing, find your Mac in the table and write down one number. Then see whether your SSD connects at it.

Check your SSD with DiskOne: https://monglebee.com/en/diskone/

---

DiskOne is made by Monglebee Works. It runs on Macs with macOS 14 or later, and your drive's information stays on your Mac. Terms differ by feature, so see the website for details. We ran the test above ourselves. Seagate, Apple and the enclosure maker did not commission it or take part.

Sources: Apple tech specs and Apple Support, USB-IF language usage guidelines, Intel's Thunderbolt 5 technical brief (all checked December 26, 2026). Speed, life and temperature figures: Monglebee Works, December 9, 2026.
