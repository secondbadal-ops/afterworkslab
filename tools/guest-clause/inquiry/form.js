'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const slug = document.documentElement.dataset.product;
  const endpoint = '/api/awl-interest/' + slug;
  const answers = ['scale','goal','intent'].map($);
  const tips = JSON.parse($('tips').content.textContent);
  const reset = () => {
    $('problem').hidden = true;
    $('summary').hidden = true;
    $('tip').hidden = $('scale').value === '';
    $('tip').textContent = tips[$('scale').value] || '';
  };
  const fail = (text, target) => {
    $('problem').textContent = text; $('problem').hidden = false;
    if (target) target.focus();
  };
  const valid = list => {
    for (const el of list) if (!el.checkValidity()) {
      fail(el.id === 'email' ? '답장 받을 이메일 형식을 확인해 주세요.' :
        el.id === 'agree' ? '동의가 있어야 접수할 수 있어요.' : '세 가지 항목을 모두 선택해 주세요.', el);
      el.reportValidity(); return false;
    }
    return true;
  };
  let live = false, stamp, sending = false;
  $('interest').addEventListener('input', reset);
  $('preview').addEventListener('click', () => {
    if (!valid(answers)) return;
    $('summary').textContent = answers.map(el => '• ' + el.selectedOptions[0].textContent).join('\n') +
      '\n여기에서만 확인할 수 있어요. 전송되지 않았습니다.';
    $('summary').hidden = false;
  });
  const options = {cache:'no-store', mode:'same-origin', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer'};
  const req = async (data={}) => {
    const r = await fetch(endpoint, {...options, ...data, signal:AbortSignal.timeout(12000)});
    if (!/^application\/json\b/i.test(r.headers.get('content-type') || '')) throw Error();
    return [r.status, await r.json()];
  };
  function gate() {
    live = false; $('waiting').hidden = true; $('closed').hidden = false;
    $('active').hidden = true; $('active').disabled = true; $('email').value=''; $('agree').checked=false;
  }
  async function open() {
    try {
      const [status, x] = await req();
      if (status !== 200 || x?.active !== true || x.slug !== slug ||
          x.version !== '2026-12-lead-1' || !x.controller || !x.contact || !x.stamp ||
          !/^\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\/?$/.test(x.policy)) return gate();
      $('contact').textContent = x.contact; $('controller').textContent = x.controller;
      $('policy').href = x.policy;
      stamp = x.stamp; live = true; $('active').disabled = false; $('active').hidden = false;
      $('waiting').hidden = true;
    } catch { gate(); }
  }
  $('interest').addEventListener('submit', async ev => {
    ev.preventDefault();
    if (!live || sending || !valid([...answers, $('email'), $('agree')])) return;
    const msg = {email:$('email').value.trim(),scale:$('scale').value,goal:$('goal').value,
      intent:$('intent').value,consent:$('agree').checked,stamp};
    sending = true; $('active').disabled = true; $('questions').disabled = true; $('problem').hidden = true;
    $('send').textContent='접수를 확인하는 중…';
    try {
      const [status,x] = await req({method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(msg)});
      if (status === 201 && x?.received === true && x.slug === slug && /^[A-F0-9]{20}$/.test(x.ticket)) {
        live=false; $('interest').reset(); $('interest').hidden=true;
        $('ticket').textContent = x.ticket; $('done').hidden=false; $('done').focus();
      } else if (status === 409 || status === 503) {
        gate(); fail('접수가 만료되었거나 중단되었어요. 새로고침 후 다시 확인해 주세요.');
      } else if (status === 422) fail('이메일 형식과 선택 항목을 확인해 주세요. 영문 주소를 사용해 주세요.');
      else throw Error();
    } catch { fail('접수를 확인하지 못했어요. 잠시 후 같은 화면에서 다시 시도해 주세요.'); }
    finally { sending=false; $('questions').disabled=false; $('active').disabled=!live; $('send').textContent='도입 문의 보내기 →'; }
  });
  window.addEventListener('pagehide', () => { $('email').value=''; $('agree').checked=false; });
  open();
})();
