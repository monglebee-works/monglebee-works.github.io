---
날짜: 2026-12-27
제목: 맥에서 외장 SSD 수명이 안 보일 때, 막히는 자리는 세 곳입니다
요약: NVMe SSD는 수명을 얼마나 썼는지와 온도를 스스로 적어 둡니다. 이 기록은 케이스 칩과 맥을 차례로 지나야 화면에 나옵니다. 내 SSD의 기록이 어디에서 막혔는지 집에서 가려내는 순서를 정리했습니다.
그림: mac-storage-health-path-ko.png
---

외장 SSD를 맥에 꽂으면 파일은 잘 열리는데 수명은 안 나올 때가 있습니다. 맥 사용자들은 SSD가 고장 난 것이냐는 질문을 자주 합니다. 수명이 안 보인다는 것만으로 고장이라고 볼 수는 없습니다. 대개는 SSD에 적힌 기록이 케이스 칩과 맥 사이에서 전해지지 않은 것입니다.

기록이 화면에 나오기까지 지나는 자리는 SSD, 케이스 안의 칩, 맥 세 곳입니다.

![SSD, 케이스 칩, 맥의 세 자리를 지나는 수명 기록](mac-storage-health-path-ko.png)

## 첫째 자리, SSD

NVMe는 SSD와 컴퓨터가 말을 주고받는 규격입니다. 이 규격을 따르는 SSD는 온도와 켜져 있던 시간, 수명을 쓴 비율을 한곳에 적어 두어야 합니다. [NVMe 기본 규격 2.4](https://nvmexpress.org/wp-content/uploads/NVM-Express-Base-Specification-Revision-2.4-Ratified-2026.07.31.pdf)의 그림 31과 213에 나옵니다. 그래서 NVMe SSD라면 첫째 자리에서 막히는 일은 드뭅니다.

앱에서 보는 「남은 수명」은 보통 100에서 이 비율을 뺀 값입니다. 비율은 제조사가 어림한 값이라 100을 넘을 수도 있습니다. 규격에는 100이 되었다고 곧 고장이라는 뜻은 아니라고 적혀 있습니다.

SATA SSD와 하드디스크는 적는 방식이 다릅니다. 이 글은 NVMe SSD를 다룹니다.

## 둘째 자리, 케이스 칩

USB로 꽂은 SSD는 맥과 바로 말하지 않습니다. 맥은 USB 저장장치에 SCSI라는 말로 묻는데 SSD는 NVMe라는 말만 알아듣습니다. 그 사이에서 케이스 칩이 통역을 합니다. USB 쪽 말은 [USB-IF의 UASP 문서](https://www.usb.org/document-library/usb-attached-scsi-protocol-uasp-v10-and-adopters-agreement)에 나옵니다.

NVMe 단체는 두 말을 어떻게 옮길지 정리해 2015년에 [SCSI 번역 안내서 1.5](https://nvmexpress.org/wp-content/uploads/NVM_Express_-_SCSI_Translation_Reference-1_5_20150624_Gold.pdf)를 냈습니다. 이 안내서를 따른다고 밝힌 케이스 칩도 있습니다. 4.2절을 보면 온도는 반드시 넘길 항목입니다. 수명을 쓴 비율이 담긴 항목은 넘겨도 되고 안 넘겨도 되는 선택 항목입니다. 온도는 나오는데 수명은 없는 외장 SSD가 있어도 이 안내서에 어긋난 것은 아닙니다.

칩마다 따로 둔 통로도 있습니다. 저장장치 상태를 읽는 공개 도구 smartmontools의 [설명서](https://manpages.debian.org/unstable/smartmontools/smartctl.8.en.html)에는 USB 케이스 칩의 종류에 따라 골라 쓰는 설정이 여러 개 있습니다. 앱이 그 칩에 맞는 방법을 모르면 기록을 꺼내기 어렵습니다.

## 셋째 자리, 맥

칩이 기록을 넘길 준비가 되어 있어도 맥에서 물어볼 길이 있어야 합니다. 애플의 2007년 [개발자 문서](https://developer.apple.com/library/archive/documentation/DeviceDrivers/Conceptual/WorkingWithSAM/WWS_SAMDevInt/WWS_SAM_DevInt.html)에는 앱이 저장장치에 SCSI 명령을 바로 보내지 못하게 설계했다고 적혀 있습니다. 앱이 사용자의 데이터를 함부로 건드리지 못하게 하려는 설계입니다.

그래서 다른 운영체제에서 읽히던 케이스가 맥에서는 안 읽힐 수 있습니다. [smartmontools](https://www.smartmontools.org/)도 지원 범위가 장치와 칩, 운영체제에 따라 다르다고 안내합니다.

USB로 꽂아도 맥에서 읽히는 제품이 있습니다. 같은 USB 연결이라도 제품과 macOS 판, 읽는 앱에 따라 수명이 보이기도 하고 안 보이기도 합니다.

맥에 들어 있는 디스크 유틸리티에는 「S.M.A.R.T. 상태」라는 칸이 있습니다. S.M.A.R.T.는 저장장치가 스스로 상태를 살피는 기능입니다. USB로 연결한 외장 SSD 가운데 이 칸이 「지원하지 않음」으로 나오는 제품이 있습니다. 「검사됨」으로 나와도 남은 수명이 몇 %인지는 보여 주지 않습니다.

## 썬더볼트와 USB4는 길이 하나 더 있습니다

썬더볼트와 USB4는 PCIe를 그대로 실어 나를 수 있습니다. PCIe는 NVMe SSD가 원래 쓰는 길입니다. 이 길로 붙으면 케이스 칩이 SCSI로 통역하지 않아도 됩니다. [인텔의 썬더볼트 3 기술 요약](https://www.thunderbolttechnology.net/sites/default/files/Thunderbolt3_TechBrief_FINAL.pdf)과 [USB-IF의 USB4 개요](https://www.usb.org/sites/default/files/D1T1-3%20-%20USB4%20System%20Overview.pdf)에서 볼 수 있습니다.

2026년 12월 26일에 저희 맥(macOS 27.3)에 붙어 있던 외장 SSD 두 개를 보았습니다. 하나는 USB4로, 하나는 썬더볼트 3으로 연결되어 있었습니다. 맥은 둘 다 PCI-Express 장치로 알아보고 S.M.A.R.T. 상태를 읽었습니다.

살필 것은 케이스 이름이 아니라 실제로 연결된 방식입니다. USB4 케이스도 USB 3 포트에 꽂으면 USB 방식으로 내려가 USB 저장장치처럼 움직입니다. [USB-IF의 USB-C 개요](https://www.usb.org/sites/default/files/D1T1-2%20-%20USB%20Type-C%20System%20Overview.pdf) 31쪽에 있는 내용입니다. 잘 보이던 수명이 다른 맥이나 다른 포트에서 사라졌다면 이것부터 살펴보십시오.

## 내 것은 어디에서 막혔나

1번과 2번은 애플이 안내하는 화면을 봅니다. 케이스와 운영체제를 바꿔 가며 가려내는 4번과 5번은 저희가 위의 문서를 바탕으로 세운 방법입니다.

1. **어느 길로 붙었는지 봅니다.** 옵션 키를 누른 채 애플 메뉴에서 [「시스템 정보」](https://support.apple.com/ko-kr/guide/system-information/syspr35536/mac)를 엽니다. 외장 SSD가 「NVMExpress」에 있으면 PCIe로 바로 붙은 것입니다. 「USB」에만 있으면 케이스 칩이 통역하는 길입니다.
2. **맥이 상태를 읽는지 봅니다.** [「디스크 유틸리티」](https://support.apple.com/ko-kr/guide/mac-help/mchlp2548/mac)의 「보기」에서 「모든 기기 보기」를 고릅니다. 외장 SSD의 맨 위 이름을 누르고 「정보」를 누릅니다. 「S.M.A.R.T. 상태」가 「검사됨」이면 상태가 맥까지 오는 길이 열려 있습니다. 남은 수명 숫자는 이 기록을 읽는 앱에서 봅니다. 「검사됨」이 아니면 둘째나 셋째 자리를 의심합니다. 다만 치명적인 하드웨어 오류가 있다는 메시지가 나오면 SSD 고장이니 데이터부터 백업합니다.
3. **USB4나 썬더볼트 케이스인데 「USB」에 있다면 꽂는 포트를 바꿉니다.** 40Gb/s 포트에 케이스에 딸려 온 케이블로 꽂고 1번을 다시 봅니다. {{있으면 mac-port-speed: 내 맥의 어느 포트가 40Gb/s인지는 [맥 포트 속도를 정리한 글](https://monglebee.com/tech/mac-storage/mac-port-speed/)에 있습니다.}}
4. **SSD를 꺼낼 수 있으면 다른 케이스에 넣어 봅니다.** 썬더볼트나 USB4 케이스에서 수명이 보이면 SSD는 제대로 적고 있었습니다.
5. **같은 케이스를 다른 운영체제에서 봅니다.** 거기에서는 보이고 맥에서만 안 보이면 셋째 자리를 의심합니다. 거기에서도 안 보이면 둘째 자리를 먼저 의심합니다. 그 컴퓨터의 앱이 칩을 몰라서 안 보일 때도 있습니다.

| 본 것 | 의심할 자리 |
|---|---|
| 「S.M.A.R.T. 상태」가 「검사됨」 | 길은 열려 있음 |
| 다른 케이스에 넣으니 보임 | 처음 케이스의 칩이나 맥 |
| 다른 운영체제에서는 보이고 맥에서만 안 보임 | 맥 |
| 다른 운영체제에서도 안 보이고 다른 케이스에서는 보임 | 처음 케이스의 칩 |

## 디스크원으로 볼 때

디스크원은 저희 몽글비제작소가 만든 맥 앱입니다. 썬더볼트나 USB4로 연결되어 맥이 건강 정보를 내주는 외장 SSD라면 남은 수명과 온도, 사용 시간을 함께 보여 줍니다. 저희가 직접 읽어 본 것은 썬더볼트 3과 USB4로 연결한 외장 SSD입니다. 받는 곳과 기능별 이용 조건은 [디스크원 홈페이지](https://monglebee.com/diskone/)에 있습니다.

## 케이스를 만드는 분께

수명 기록은 SSD 안에 이미 있습니다. 케이스가 그 기록을 맥이 읽을 수 있는 길로 건네면 맥 사용자도 수명을 볼 수 있습니다.

맥에 꽂았을 때 무엇이 보여야 하는지 저희가 기준을 정리하고 있습니다. 자세한 내용은 제휴사에 제공합니다.
