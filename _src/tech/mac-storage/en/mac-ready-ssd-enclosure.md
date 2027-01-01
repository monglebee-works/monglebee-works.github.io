---
날짜: 2026-12-30
제목: What an SSD enclosure should show on a Mac, and where to build it in
요약: Five things a Mac should show when you plug in an SSD enclosure. Over USB4 and Thunderbolt, the SSD's health data reaches the Mac as is. Over USB, it depends on the chip and its firmware. A draft proposal from Monglebee Works that starts with the easier steps, choosing parts and updating firmware.
그림: mac-storage-five-things-en.png
---

If you use an SSD in an external enclosure, you probably want to know whether it's running hot and how much life it has left. The SSD keeps both answers in its own log. With some enclosures, they never make it to your Mac's screen.

This article is for the companies that make enclosures and the chips inside them, and for Mac users choosing one. It covers what a Mac should show and where to start building that in. This is a draft standard proposed by Monglebee Works.

![Five things a Mac should show, and three steps: enclosure, firmware, chip design](mac-storage-five-things-en.png)

## Five things a Mac should show

| What to show | What it tells the user | Where the value comes from |
|---|---|---|
| Temperature | Whether the SSD heats up during large copies | The SSD's health log |
| Life left | Whether it's getting close to time for a new SSD | The SSD's health log |
| Total data written | How much has been written to the SSD so far | The SSD's health log |
| Connection speed | Whether the enclosure connected at the speed it should | The Mac's connection details |
| Product and chip names | Which product it is, and who to ask when something goes wrong | The names the enclosure and chip report to the Mac |

NVMe SSDs record the first three themselves. Figure 213 of the [NVMe Base Specification 2.4](https://nvmexpress.org/wp-content/uploads/NVM-Express-Base-Specification-Revision-2.4-Ratified-2026.07.31.pdf) has fields for temperature, percentage used and data written. Life left is 100 minus the percentage used. The values are already in the SSD, so the enclosure doesn't have to measure them.

People need the name to identify what they bought. One enclosure we test with shows up on a Mac as "USB4.0 SSD," which doesn't tell you who made it or which model it is. The manufacturer field shows the chip maker, not the enclosure maker.

## Where you start depends on the connection

Over USB4 and Thunderbolt, the SSD's health data reaches the Mac as is, because the drive connects over PCIe, the link NVMe SSDs already use. In November 2026 we connected three external SSDs to a MacBook Pro with M3 Max, one over USB4 and two over Thunderbolt 3. DiskOne, then in development, read life and temperature from all three.

USB4 parts still need a check. Page 11 of the USB-IF's [USB4 overview](https://www.usb.org/sites/default/files/D1T1-3%20-%20USB4%20System%20Overview.pdf) lists PCIe as optional for peripherals, so confirm that the USB4 part you choose has it.

Over USB, a chip in the enclosure translates what the SSD says into the language of USB storage. What reaches the Mac depends on that chip and its firmware. In NVM Express's [SCSI Translation Reference 1.5](https://nvmexpress.org/wp-content/uploads/NVM_Express_-_SCSI_Translation_Reference-1_5_20150624_Gold.pdf), passing along the percentage used is optional. When the chip does pass a value along, macOS and the app still have to receive it before you see it on screen.

We're continuing our tests over USB, and we're inviting enclosure and chip makers to a technical partnership.

## Start with the easier steps

### Enclosure: when you're choosing parts

For a new enclosure, choose Thunderbolt parts, or USB4 parts that support PCIe. Put an NVMe SSD in it, connect it over Thunderbolt or USB4, and the SSD's health data reaches the Mac as is. If the enclosure is already on sale, plug it into a Mac and see which of the five show up.

### Firmware: when the chip is already chosen

Check that the product name appears correctly and that the SSD's health log reaches the Mac. Start with whatever a firmware update can fix.

### Chip design: when you're planning the next chip

Design in a path that carries the SSD's health data to the Mac. A feature built into one chip can carry over to the enclosures that use it.

Details on what to build in at each step, and how to test it, are available to partner companies.

## If you're choosing an enclosure for your Mac

Ask the seller these questions before you buy:

1. Do the SSD's temperature and life left show up on a Mac?
2. Was that checked over USB, USB4 or Thunderbolt?
3. Which Mac and which version of macOS was it checked on?

Then make sure your Mac has a port to match. Our [guide to Mac port speeds](https://monglebee.com/en/tech/mac-storage/mac-port-speed/) lists them by model.

If you already own the enclosure, you can find its connection speed and name in System Information on your Mac. Look for it under "Thunderbolt/USB4" or "USB." Temperature, life left and total data written show up in an app that reads the SSD's health log, as long as the enclosure passes them to the Mac.

## Checking with DiskOne

DiskOne is a Mac app we make at Monglebee Works. When an external SSD is connected over Thunderbolt or USB4 and macOS provides its health data, DiskOne shows the temperature, life left, data written, connection speed and the SSD's product name in one app. The chip name appears when it's a chip DiskOne can identify. For drives connected over USB, you can see the connection speed. The [DiskOne page](https://monglebee.com/en/diskone/) has the download and the terms for each feature.

## A technical partnership

While building DiskOne, we tested storage on a Mac over USB4, Thunderbolt and USB. If your company makes enclosures or chips, we can start together by checking which of the five things show up on a product you already sell. Reach us at hello@monglebee.com.
