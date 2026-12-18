/* 중고 맥 사기 전 점검표 (/diskone/used-mac-checklist/): 인쇄 단추만. 점검 칸은 화면에서 눌러 볼 수 있고 아무 데도 저장·전송하지 않는다. */
document.getElementById("ck-print")?.addEventListener("click", function () {
  if (window.mgTrack) window.mgTrack("checklist_print");
  window.print();
});
