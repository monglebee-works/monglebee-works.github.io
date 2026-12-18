<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>몽글비제작소 컨설팅과 강의 제안서</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Hahmlet:wght@500;800&family=Gowun+Dodum&display=swap" rel="stylesheet">
<style>
:root{--ink:#2B2B29;--sub:#5F5F5A;--honey:#FFC93C;--honey-soft:#FFF4D1;--gray:#F6F6F3;--line:#E5E5E0;--paper:#FFFFFF}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font-family:"Gowun Dodum",system-ui,sans-serif;font-size:17px;line-height:1.75;word-break:keep-all;overflow-wrap:break-word}
.wrap{max-width:1040px;margin:0 auto;padding:0 32px}
h1,h2,h3{font-family:"Hahmlet",serif;font-weight:800;line-height:1.3;margin:0}
h1{font-size:clamp(2rem,5vw,3.4rem);letter-spacing:-.02em;max-width:16ch}
h2{font-size:clamp(1.5rem,3vw,2.1rem);margin-bottom:12px}
h3{font-size:1.15rem;margin-bottom:6px}
p{margin:0 0 14px;max-width:62ch}
.lead{font-size:1.15rem;color:var(--sub)}
section{padding:72px 0;border-top:1px solid var(--line)}
header{padding:40px 0 64px}
.brand{display:flex;justify-content:space-between;align-items:center;font-size:.95rem;color:var(--sub);margin-bottom:56px}
.brand b{font-family:"Hahmlet",serif;font-weight:800;color:var(--ink);font-size:1.05rem}
.hero{display:grid;grid-template-columns:1.1fr .9fr;gap:48px;align-items:end}
.hero .lead{margin-top:20px}

/* 결재 기록: 승인·반려 비율 한 줄 */
.log{margin:0;background:var(--gray);border-radius:18px;padding:24px}
.log-cap{font-size:.92rem;color:var(--sub);margin:0 0 16px}
.split{display:flex;gap:4px;height:56px}
.split i{display:block;border-radius:8px}
.split .ok{background:var(--honey)}
.split .no{background:repeating-linear-gradient(135deg,var(--honey) 0 6px,#FFE7A3 6px 12px)}
.log-foot{font-size:.9rem;color:var(--sub);margin:14px 0 0}
.log-total{display:flex;gap:28px;margin-top:14px;font-size:.95rem}
.log-total strong{font-family:"Hahmlet",serif;font-size:1.35rem;display:block;line-height:1.2}

.facts{display:grid;grid-template-columns:repeat(3,1fr);gap:0;margin-top:28px;border-top:2px solid var(--ink)}
.facts div{padding:18px 18px 18px 0;border-bottom:1px solid var(--line)}
.facts strong{font-family:"Hahmlet",serif;font-size:1.5rem;display:block;line-height:1.3}
.facts span{font-size:.95rem;color:var(--sub)}
.made{margin-top:22px;font-size:1rem}

.six{display:grid;grid-template-columns:repeat(3,1fr);gap:28px 36px;margin-top:28px}
.six p{font-size:.98rem;color:var(--sub);margin:0}

/* 막혔던 일 → 푼 방법: 결재대장처럼 한 줄씩 */
.ledger{margin-top:28px;border-top:2px solid var(--ink)}
.row{display:grid;grid-template-columns:1fr 64px 1fr;gap:16px;align-items:start;padding:16px 0;border-bottom:1px solid var(--line)}
.row .stamp{justify-self:center;font-size:.8rem;font-weight:700;padding:2px 10px;border-radius:999px;background:var(--honey);white-space:nowrap}
.row .fix{color:var(--ink)}
.row .bad{color:var(--sub)}
.note{margin-top:20px;font-size:.92rem;color:var(--sub)}

.steps{display:grid;grid-template-columns:repeat(4,1fr);gap:0;margin-top:28px;counter-reset:s}
.step{padding:20px 20px 20px 0;border-top:4px solid var(--honey)}
.step+.step{padding-left:20px}
.step .n{font-family:"Hahmlet",serif;font-weight:800;font-size:.95rem;color:var(--sub)}
.step p{font-size:.95rem;margin:4px 0 10px}
.step .get{font-size:.9rem;background:var(--honey-soft);padding:6px 10px;border-radius:8px;display:inline-block}
.deliver{columns:2;column-gap:40px;margin:24px 0 0;padding-left:20px}
.deliver li{margin-bottom:6px;break-inside:avoid}

.courses{margin-top:28px}
.course{display:grid;grid-template-columns:260px 1fr;gap:32px;padding:24px 0;border-top:1px solid var(--line)}
.course:first-child{border-top:2px solid var(--ink)}
.course dl{display:grid;grid-template-columns:110px 1fr;gap:6px 16px;margin:0;font-size:.98rem}
.course dt{color:var(--sub)}
.course dd{margin:0}
.course .blank{color:var(--sub)}
.course .after{font-weight:700}

footer{padding:32px 0 48px;font-size:.9rem;color:var(--sub);border-top:1px solid var(--line)}

@media (max-width:820px){
  .wrap{padding:0 16px}
  .hero,.course{grid-template-columns:1fr;gap:24px}
  .facts,.six,.steps{grid-template-columns:1fr 1fr}
  .step+.step{padding-left:0}.step:nth-child(even){padding-left:16px}
  .deliver{columns:1}
  section{padding:52px 0}
}
@media (max-width:520px){
  body{font-size:16px}
  .facts,.six,.steps{grid-template-columns:1fr}
  .step:nth-child(even){padding-left:0}
  .row{grid-template-columns:1fr;gap:6px}.row .stamp{justify-self:start}
  .course dl{grid-template-columns:1fr}.course dt{margin-top:6px}
  .brand{margin-bottom:36px}
}
@media print{
  @page{size:A4;margin:14mm}
  body{font-size:11pt}
  section{padding:24px 0;break-inside:auto}
  header{padding:0 0 24px}
  .row,.course,.step,.facts div,.mgb-contact{break-inside:avoid}
  h2,h2+p,.lead{break-after:avoid}
  footer{padding:8px 0 0}
  .log,.split i,.stamp,.step,.get,.mgb-btn{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .mgb-contact .mgb-sub{font-size:9pt}
}
</style>
</head>
<body>
<style>.mg-back{margin:0;padding:12px 16px;font:16px/1.5 "Gowun Dodum",system-ui,sans-serif}.mg-back a{color:#2B2B29}@media print{.mg-back{display:none}}</style>
<p class="mg-back"><a href="/">몽글비제작소</a> · <a href="/lab/">{{lab.name}}</a> · <a href="/lab/consulting/">컨설팅</a></p>
<div class="wrap">
<header>
  <div class="brand"><b>몽글비제작소</b><span>2026년 12월 제안서</span></div>
  <div class="hero">
    <div>
      <h1>AI가 일한 기록을 보고 여러분 회사를 세웁니다</h1>
      <p class="lead">사장 1명이 AI 임원 9명과 회사를 굴립니다. 거쳐 간 AI 직원은 100명이 넘습니다. 막힌 일과 푼 방법을 날마다 적어 둔 그 기록으로 1인 AI 회사 구축 컨설팅과 AI 강의를 합니다.</p>
    </div>
    <figure class="log" aria-label="AI 임원 결재 기록: 승인 328번, 반려 230번">
      <p class="log-cap">AI 임원이 결재한 기록</p>
      <div class="split" aria-hidden="true"><i class="ok" style="flex:328"></i><i class="no" style="flex:230"></i></div>
      <div class="log-total"><div><strong>328</strong>승인</div><div><strong>230</strong>반려</div></div>
      <p class="log-foot">작업자가 낸 결과 가운데 기준에 못 미친 것은 이유를 적어 돌려보냈습니다.</p>
    </figure>
  </div>
</header>

<section>
  <h2>따라 하기 어려운 이유: 모든 일이 기록으로 남아 있습니다</h2>
  <p>AI가 낸 결과는 AI 임원이 직접 결재했습니다. 틀린 것은 반려하고, 반려할 때마다 오답노트에 적었습니다. 이 기록은 날마다 빠짐없이 쌓였습니다.</p>
  <div class="facts">
    <div><strong>6곳</strong><span>결재대장을 따로 쓰는 AI 부서</span></div>
    <div><strong>100명 넘게</strong><span>일을 맡았다 끝내고 나간 AI 직원</span></div>
    <div><strong>169개</strong><span>오답노트 항목(676줄)</span></div>
    <div><strong>8개</strong><span>말 대신 막는 자동 검사 장치(훅)</span></div>
    <div><strong>9명</strong><span>결재하고 검수하는 AI 임원</span></div>
    <div><strong>513개</strong><span>깔아 두고 시험한 스킬(에이전트 129, 플러그인 33, MCP 22)</span></div>
  </div>
  <p class="made">이 방식으로 실제로 만든 것: 앱스토어에 올린 앱, 홈페이지 놀이터, 유튜브 쇼츠 채널과 블로그 글.</p>
</section>

<section>
  <h2>AI 시스템 구축 컨설팅</h2>
  <p class="lead">1인 AI 회사를 세우는 것부터 시작합니다. 이미 AI를 쓰는데 자꾸 막히거나 결과가 들쭉날쭉하다면 그 지점부터 풉니다.</p>
  <div class="six">
    <div><h3>임원 AI</h3><p>방향을 잡고 결과를 검수합니다. 일은 맡기고 판단만 합니다.</p></div>
    <div><h3>작업자</h3><p>일 하나를 맡아 끝내고 나가는 AI 직원. 필요할 때 띄우고 끝나면 거둡니다.</p></div>
    <div><h3>결재</h3><p>결과는 바로 나가지 않습니다. 임원이 승인하거나 이유를 적어 반려합니다.</p></div>
    <div><h3>오답노트</h3><p>반려마다 틀린 것, 왜, 바른 기준, 확인법 네 줄을 적고 다음 일 전에 읽습니다.</p></div>
    <div><h3>자동 검사 훅</h3><p>여러 번 말해도 빠지는 것은 장치가 막습니다. 빠지면 다음 단계로 못 갑니다.</p></div>
    <div><h3>기록 남기기</h3><p>대화가 길어지면 AI는 잊습니다. 기록으로 남겨 새 대화에서도 이어 갑니다.</p></div>
  </div>
</section>

<section>
  <h2>우리가 막혔던 일과 푼 방법</h2>
  <p>컨설팅은 이 기록에서 시작합니다. 모두 우리 회사에서 실제로 있었던 일입니다.</p>
  <div class="ledger" role="list">
    <div class="row" role="listitem"><span class="bad">썸네일과 인트로를 여러 번 말했는데도 빠진 채 영상이 올라갔다</span><span class="stamp">해결</span><span class="fix">올리기 직전 자동 검사. 하나라도 빠지면 업로드가 막힌다</span></div>
    <div class="row" role="listitem"><span class="bad">AI가 같은 실수를 되풀이했다</span><span class="stamp">해결</span><span class="fix">반려마다 네 줄 오답노트, 일 시작 전에 읽기</span></div>
    <div class="row" role="listitem"><span class="bad">화면 숫자 한 자리가 원문과 달랐다</span><span class="stamp">해결</span><span class="fix">검수 AI가 원문과 대조해 반려하고 다시 시킨다</span></div>
    <div class="row" role="listitem"><span class="bad">작업자가 엉뚱한 계정으로 메시지를 보냈다</span><span class="stamp">해결</span><span class="fix">밖으로 나가는 일은 보내는 계정을 확인해야 보낸다</span></div>
    <div class="row" role="listitem"><span class="bad">너무 자주 올려 SNS 계정이 막혔다</span><span class="stamp">해결</span><span class="fix">같은 계정 게시는 장부 하나에 먼저 적고 횟수를 센다</span></div>
    <div class="row" role="listitem"><span class="bad">AI가 해 보지도 않은 경험을 글에 지어냈다</span><span class="stamp">해결</span><span class="fix">「써 봤다」는 기록이 있는 것만 쓴다</span></div>
    <div class="row" role="listitem"><span class="bad">시킨 일이 이틀 동안 멈춰 있었다</span><span class="stamp">해결</span><span class="fix">노는 시간을 막는 장치, 받은 날 끝까지 가는 길</span></div>
    <div class="row" role="listitem"><span class="bad">도구는 수백 개 깔아 놓고 안 썼다</span><span class="stamp">해결</span><span class="fix">일 종류마다 필수 도구 표, 안 쓰면 결재에서 막힌다</span></div>
    <div class="row" role="listitem"><span class="bad">대화가 길어지면 앞 지시를 잊었다</span><span class="stamp">해결</span><span class="fix">새 대화가 열리면 남은 지시와 기록을 다시 띄운다</span></div>
  </div>
  <p class="note">규정 전문, 훅 코드, 지시문 틀은 이 제안서에 싣지 않습니다. 컨설팅에서 회사 사정에 맞게 만들어 드립니다.</p>
</section>

<section>
  <h2>도입 단계</h2>
  <div class="steps">
    <div class="step"><span class="n">1단계</span><h3>진단</h3><p>지금 일의 흐름과 막히는 곳을 함께 봅니다.</p><span class="get">막힘 원인 정리표</span></div>
    <div class="step"><span class="n">2단계</span><h3>설계</h3><p>임원과 작업자 역할, 결재 순서, 기록 방식을 정합니다.</p><span class="get">AI 조직도와 일 흐름도</span></div>
    <div class="step"><span class="n">3단계</span><h3>구축</h3><p>실제 컴퓨터에 임원 AI, 작업자, 결재대장, 오답노트, 훅을 세웁니다.</p><span class="get">돌아가는 1인 AI 회사</span></div>
    <div class="step"><span class="n">4단계</span><h3>운영 교육</h3><p>직접 굴리고 고쳐 쓰는 법을 익힙니다.</p><span class="get">운영 안내서와 점검표</span></div>
  </div>
  <h3 style="margin-top:40px">받으시는 것</h3>
  <ul class="deliver">
    <li>막힘 원인 정리표</li><li>AI 조직도와 일 흐름도</li><li>결재대장, 오답노트, 작업 일지 양식</li>
    <li>회사 사정에 맞춘 자동 검사 훅</li><li>일 종류별 필수 도구 표</li><li>운영 안내서와 점검표</li>
  </ul>
</section>

<section>
  <h2>AI 강의</h2>
  <p class="lead">코딩을 몰라도 됩니다. 설명보다 직접 만들어 보는 시간이 깁니다.</p>
  <div class="courses">
    <article class="course"><h3>바이브 코딩 첫걸음</h3><dl>
      <dt>대상</dt><dd>코딩을 한 번도 안 해 본 분</dd>
      <dt>시간</dt><dd class="blank">문의 주시면 맞춰 안내</dd>
      <dt>배우는 것</dt><dd>AI에게 말로 앱을 시키는 법, 화면과 기능을 나눠 부탁하는 법, 오류가 났을 때 고치는 순서</dd>
      <dt>끝나면</dt><dd class="after">내가 만든 작은 앱 하나를 내 컴퓨터에서 돌려 봅니다</dd></dl></article>
    <article class="course"><h3>AI 직원 만들기</h3><dl>
      <dt>대상</dt><dd>혼자 일하면서 반복 업무를 AI에게 넘기고 싶은 분</dd>
      <dt>시간</dt><dd class="blank">문의 주시면 맞춰 안내</dd>
      <dt>배우는 것</dt><dd>임원 AI와 작업자 나누기, 결재와 반려 기준 세우기, 오답노트 쓰기</dd>
      <dt>끝나면</dt><dd class="after">내 일에 맞는 AI 직원 한 팀을 꾸리고 결과를 검수합니다</dd></dl></article>
    <article class="course"><h3>AI로 홍보 쇼츠와 블로그</h3><dl>
      <dt>대상</dt><dd>가게, 서비스, 내 일을 꾸준히 알리고 싶은 분</dd>
      <dt>시간</dt><dd class="blank">문의 주시면 맞춰 안내</dd>
      <dt>배우는 것</dt><dd>실제 있었던 일을 글감으로 고르는 법, 블로그 글과 쇼츠 대본 만들기, AI가 지어낸 말 걸러 내기</dd>
      <dt>끝나면</dt><dd class="after">블로그 글 한 편과 쇼츠 대본 한 편을 완성합니다</dd></dl></article>
    <article class="course"><h3>우리 회사 AI 도구 고르는 법</h3><dl>
      <dt>대상</dt><dd>도구가 너무 많아 무엇부터 써야 할지 모르는 분과 팀</dd>
      <dt>시간</dt><dd class="blank">문의 주시면 맞춰 안내</dd>
      <dt>배우는 것</dt><dd>스킬, 에이전트, 플러그인, MCP가 각각 무엇인지, 비싼 AI와 싼 AI에 일을 나눠 맡기는 법, 우리가 써 보고 걸러 낸 사례</dd>
      <dt>끝나면</dt><dd class="after">우리 일에 꼭 필요한 도구만 골라 연결합니다</dd></dl></article>
    <article class="course"><h3>AI가 잊지 않게, 기록 남기기</h3><dl>
      <dt>대상</dt><dd>대화가 길어지면 AI가 앞 내용을 잊어 답답했던 분</dd>
      <dt>시간</dt><dd class="blank">문의 주시면 맞춰 안내</dd>
      <dt>배우는 것</dt><dd>기억 노트와 작업 일지 만들기, 새 대화에서 이어 가는 법</dd>
      <dt>끝나면</dt><dd class="after">며칠 지난 일도 AI가 기록을 보고 이어서 합니다</dd></dl></article>
  </div>
</section>

<section>
  <h2>진행 안내</h2>
  <p>비용, 방식(온라인 또는 대면), 일정은 하시려는 일에 맞춰 정합니다. 아래에서 편한 길로 연락 주세요.</p>
  </div>
  <section class="mgb-contact" aria-labelledby="mgb-contact-title">
  <style>
    .mgb-contact{--ink:#2B2B29;--sub:#5F5F5A;--honey:#FFC93C;--line:#E5E5E0;font-family:var(--font-body,"Gowun Dodum","Apple SD Gothic Neo",system-ui,sans-serif);color:var(--ink);background:#fff;word-break:keep-all;border:1px solid var(--line);border-radius:20px;padding:32px 28px;max-width:760px;margin:0 auto;box-sizing:border-box}
    .mgb-contact *{box-sizing:border-box}
    .mgb-contact h2{font-family:var(--font-display,"Hahmlet",serif);font-weight:800;font-size:1.6rem;line-height:1.3;margin:0 0 8px}
    .mgb-contact p{margin:0 0 24px;color:var(--sub);line-height:1.7}
    .mgb-contact ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
    .mgb-contact a.mgb-btn{display:flex;align-items:center;gap:10px;min-height:60px;padding:12px 16px;border-radius:14px;background:var(--honey);color:var(--ink);text-decoration:none;font-weight:700;font-size:1rem;line-height:1.3}
    .mgb-contact a.mgb-btn:hover{background:#FFD566}
    .mgb-contact a.mgb-btn:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
    .mgb-contact a.mgb-btn svg{flex:none;width:22px;height:22px}
    .mgb-contact .mgb-sub{display:block;font-weight:400;font-size:.85rem}
    .mgb-contact .mgb-alt{margin:14px 0 0;font-size:.9rem}
    .mgb-contact .mgb-alt a{color:var(--ink)}
    @media (max-width:640px){.mgb-contact{padding:24px 18px}.mgb-contact ul{grid-template-columns:1fr}.mgb-contact a.mgb-btn{min-height:64px;font-size:1.1rem}}
  </style>
  <h2 id="mgb-contact-title">강의와 컨설팅 문의</h2>
  <p>하고 싶은 일을 짧게 적어 보내 주세요. 편한 길 하나로 연락 주시면 맞춰 안내해 드립니다.</p>
  <ul>
    <li><a class="mgb-btn" href="mailto:monglebeeworks@gmail.com?subject=%5B%EA%B0%95%EC%9D%98%C2%B7%EC%BB%A8%EC%84%A4%ED%8C%85%20%EB%AC%B8%EC%9D%98%5D" aria-label="메일로 문의하기, monglebeeworks@gmail.com">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
      <span>메일 문의<span class="mgb-sub">monglebeeworks@gmail.com</span></span></a></li>
    <li><a class="mgb-btn" href="tel:010-4254-3735" aria-label="전화 문의, 010-4254-3735">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>
      <span>전화 문의<span class="mgb-sub">010-4254-3735</span></span></a></li>
    <li><a class="mgb-btn" href="https://pf.kakao.com/_fnmxmX/chat" target="_blank" rel="noopener" aria-label="카카오톡 채널 1:1 채팅으로 문의하기, 새 창">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 4C7 4 3 7.1 3 11c0 2.5 1.7 4.7 4.2 6L6.5 20l3.6-2.2c.6.1 1.3.2 1.9.2 5 0 9-3.1 9-7s-4-7-9-7"/></svg>
      <span>카카오톡 채팅<span class="mgb-sub">몽글비제작소 채널</span></span></a></li>
  </ul>
  <p class="mgb-alt">둘째 메일: <a href="mailto:monglebeekorea@gmail.com?subject=%5B%EA%B0%95%EC%9D%98%C2%B7%EC%BB%A8%EC%84%A4%ED%8C%85%20%EB%AC%B8%EC%9D%98%5D">monglebeekorea@gmail.com</a></p>
</section>

  <p class="note" style="margin-top:28px">몽글비제작소. 이 제안서의 숫자는 우리 결재대장과 오답노트를 직접 센 값입니다(2026년 12월 13일 기준).</p>
</section>
</div>
</body>
</html>
