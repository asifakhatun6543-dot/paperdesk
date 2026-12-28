const steps = [
  ['Convert Word to PDF', 'Choose a Word file to turn into a PDF.', 'Word converted'],
  ['Edit and sign', 'Fix a typo or add your signature.', 'Signature added'],
  ['Save to your device', 'Download the signed PDF to keep a copy.', 'PDF saved']
]

// The preview is an illustration. Only the CTA opens a tool.
function preview(icon) {
  return `<div class="walkPreview" aria-hidden="true">
    <svg viewBox="0 0 1120 714" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="walkDots" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.6" fill="white"/>
        </pattern>
        <linearGradient id="walkCanvas" x2="1" y2=".5">
          <stop stop-color="#e3eaf3"/><stop offset="1" stop-color="#d3e3f8"/>
        </linearGradient>
        <rect id="walkGrip" width="15" height="15" x="-7.5" y="-7.5" rx="3" stroke="#064be6" stroke-width="3.5" fill="white"/>
      </defs>
      <path d="M0 122Q90 25 254 0M0 426Q35 368 102 319M560 714Q900 634 1120 398" stroke="white" opacity=".85" stroke-width="1.6"/>
      <path d="M972 6h138v96H972zM8 582h90v116H8z" fill="url(#walkDots)" opacity=".85"/>
      <g class="walkWindow">
        <rect x="92" y="62" width="940" height="598" rx="22" fill="url(#walkCanvas)" stroke="white" stroke-width="4"/>
        <path d="M92 135V85q0-23 23-23h894q23 0 23 23v50Z" fill="#fcfdff"/>
        <path stroke="#ccd4df" stroke-width="2" d="M94 135H1030M462 79v38m106 0V79m120 0v38m96 0V79m121 0v38"/>
        <rect x="124" y="77" width="42" height="42" rx="7" fill="#db0927"/>
        <path transform="translate(126 80) scale(1.54)" stroke="#fff" stroke-width="1.35" stroke-linejoin="round" d="M8 17c4-7 6-16 4-14s-1 11 6 12-5-5-12 1 2 3 2 1Z"/>
        <text x="185" y="107" font-size="28" font-weight="700" fill="currentColor">Proposal.pdf</text>
        <g color="#232325">
          <g transform="translate(498 80)">${icon('text',36)}</g>
          <g class="walkPen" transform="translate(587 73)">
            <rect width="80" height="50" rx="10" fill="#d3e2ff"/>
            <path d="M21 41l3-11L50 5q3-3 7 1l2 2q4 4 0 8L33 39Z M46 10l9 10" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>
          </g>
          <g transform="translate(705 80)">${icon('image',36)}</g>
          <g transform="translate(820 79)">${icon('undo',38)}</g>
          <g class="walkDownload" transform="translate(942 75)" color="white">
            <rect width="60" height="46" rx="9" fill="#064ce9"/>
            <g transform="translate(14 7)">${icon('download',32)}</g>
          </g>
        </g>
        <g class="walkPaper">
          <rect x="199" y="155" width="710" height="503" rx="5" fill="#fff"/>
          <path fill="#006aff" d="M250 212l25-31h19l-25 31Z"/><path fill="#5987fb" d="M273 212l23-28h18l-23 28Z"/>
          <text x="252" y="276" font-size="54" font-weight="700" letter-spacing="-2" fill="currentColor">Project proposal</text>
          <path d="M261 324h591M261 355h492M261 386h369" stroke="#c0cad8" stroke-width="15" stroke-linecap="round"/>
          <text x="253" y="445" font-size="23" fill="currentColor">Signature</text>
          <path d="M258 580H634" stroke="#c0cad8" stroke-width="2"/>
          <path class="walkInk" pathLength="1" d="M296 554C274 542 366 464 398 480S363 575 333 571S388 516 404 527S379 559 437 530S481 482 449 512S425 552 458 530S443 554 480 534S488 546 515 532S504 552 572 524Q597 513 611 512" stroke="#0346ea" stroke-width="4.5" stroke-linecap="round"/>
          <g class="walkSelection">
            <rect x="259" y="468" width="375" height="112" stroke="#0346ea" stroke-width="2" stroke-dasharray="11 6" fill="none"/>
            <use href="#walkGrip" x="259" y="468"/><use href="#walkGrip" x="634" y="468"/>
            <use href="#walkGrip" x="259" y="580"/><use href="#walkGrip" x="634" y="580"/>
            <path class="walkPointer" d="M592 563l7 54 12-11 11 21 13-7-12-21 18-2Z" fill="#061741" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>
          </g>
        </g>
      </g>
      <g class="walkToast">
        <rect x="744" y="562" width="330" height="74" rx="19" fill="white"/>
        <circle cx="789" cy="599" r="20" fill="#16a237"/>
        <path d="M779 599l7 7 14-15" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="822" y="609" font-weight="700" font-size="29" letter-spacing="-1" fill="currentColor">${steps[1][2]}</text>
      </g>
    </svg>
  </div>`
}

function walkthrough(icon) {
  return `<section class="pdfWalk" id="why-choose" aria-labelledby="walkHeading" data-step="2">
    <h2 id="walkHeading">Why choose <span>PDFWITHLOVE?<svg viewBox="0 0 200 24" aria-hidden="true"><path d="M5 18Q88 -1 195 10" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/></svg></span></h2>
    <p>From Word to a signed PDF, right in your browser.</p>
    <div class="walkBody">
      <div class="walkSteps" role="group" aria-label="Preview a workflow step">
        ${steps.map(([title,detail],i)=>`<button type="button" class="walkStep${i===0?" done":""}" aria-pressed="${i===1}" data-stage="${i+1}">
          <span class="walkMarker" aria-hidden="true"><span>${i+1}</span>${icon('check',24)}</span>
          <span><strong>${title}</strong><small>${detail}</small></span>
        </button>`).join('')}
      </div>
      ${preview(icon)}
      <div class="walkAction">
        <button type="button" data-open="pdfedit"><span>Open PDF editor</span>${icon('arrow',32)}</button>
        <small>Free · No account needed</small>
      </div>
    </div>
  </section>`
}

let entrance
export function mountWalkthrough(root) {
  entrance?.disconnect()
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    entrance = new IntersectionObserver(([entry], observer) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('playing')
        observer.disconnect()
      }
    }, {threshold: 0.24})
    entrance.observe(root)
  }
  const buttons = root.querySelectorAll('.walkStep')
  const action = root.querySelector('.walkAction button')
  buttons.forEach((button, i) => {
    button.onclick = () => {
      root.dataset.step = button.dataset.stage
      buttons.forEach((item, j) => {
        item.setAttribute('aria-pressed', String(item === button))
        item.classList.toggle('done', j < i)
      })
      root.querySelector('.walkToast text').textContent = steps[i][2]
      action.dataset.open = i === 0 ? 'docx2pdf' : 'pdfedit'
      action.querySelector('span').textContent = i === 0 ? 'Open Word to PDF' : 'Open PDF editor'
    }
  })
}

// Render only on Home. Buttons use the same workspace routing as popular cards.
export function overview(total,icon){
 return `<section class="aboutTools" aria-labelledby="aboutHeading">
 <div class="aboutLead"><div><span class="aboutBadge">100% ON-DEVICE · ZERO UPLOADS</span><h2 id="aboutHeading">What is PDFWITHLOVE?</h2><p>PDFWITHLOVE is a private, local-first toolkit of ${total} browser tools for PDFs, Office documents, images, media, and developer workflows — no installation or account needed.</p></div>
 <div class="examplePath"><b>Try a document workflow</b><div><button data-open="docx2pdf">Word to PDF</button><span class="flowArrow" aria-hidden="true">→</span><button data-open="pdfedit">Edit &amp; sign</button></div></div></div>
 ${walkthrough(icon)}
 <nav class="securityRefs" aria-label="Security and PDF resources">
  <a href="https://www.iso.org/standard/27001" target="_blank" rel="noopener noreferrer" aria-label="Read the ISO 27001 standard" title="Read the ISO 27001 standard">
   <svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/><ellipse cx="18" cy="18" rx="7.5" ry="15"/><path d="M4 13h28M4 23h28M7 8q11 4 22 0M7 28q11-4 22 0M18 3v30"/></svg>
   <span><b>ISO 27001</b><small>Standard ↗</small></span>
  </a>
  <a href="/security/" aria-label="Read about connection security" title="PDFWITHLOVE security">
   <svg viewBox="0 0 36 36" aria-hidden="true"><path stroke-width="3.5" d="M9.5 16v-5a8.5 8.5 0 1 1 17 0v5"/><rect x="4" y="14" width="28" height="20" rx="4" fill="currentColor" stroke="none"/><path stroke="var(--paper)" stroke-width="2.7" d="m12 24 4 4 8-8"/></svg>
   <span><b>HTTPS</b><small>Connection</small></span>
  </a>
  <a href="https://pdfa.org/" target="_blank" rel="noopener noreferrer" aria-label="Visit the PDF Association" title="Visit the PDF Association">
   <svg viewBox="0 0 36 36" aria-hidden="true" style="fill:currentColor;stroke:none"><path d="M2 24h9v9H2zm11-11h9v9h-9zM24 2h9v9h-9zM13 24h9v9h-9zm11-11h9v9h-9z"/></svg>
   <span><b>PDF</b><small>Association ↗</small></span>
  </a>
 </nav>
 </section>`
}
