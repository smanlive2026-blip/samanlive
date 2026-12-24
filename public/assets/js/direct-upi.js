// LOCATION: public/assets/js/direct-upi.js - V1 COMMON SYSTEM - DIRECT UPI PAYMENT UI - FULL CODE
// Hotel, Shop, SehatLive sab customer pages me chalega
// QR customer ke phone me hi banega, UPI details third-party website ko nahi jayengi

(function () {
  let qrLibraryPromise = null;
  let countdownTimer = null;

  function esc(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function paisa(amount) {
    return '₹' + Number(amount || 0).toLocaleString('en-IN', {
      maximumFractionDigits: 2
    });
  }

  function qrLibraryLoad() {
    if (window.QRCode) return Promise.resolve();

    if (!qrLibraryPromise) {
      qrLibraryPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src =
          'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js';
        script.onload = resolve;
        script.onerror = () =>
          reject(new Error('QR load nahi hua'));
        document.head.appendChild(script);
      });
    }

    return qrLibraryPromise;
  }

  async function qrDikhao(elementId, qrText) {
    const box = document.getElementById(elementId);
    if (!box) return;

    box.innerHTML =
      '<div style="padding:28px;color:#64748b;font-weight:700">QR ban raha hai...</div>';

    try {
      await qrLibraryLoad();
      box.innerHTML = '';

      new window.QRCode(box, {
        text: qrText,
        width: 230,
        height: 230,
        colorDark: '#111827',
        colorLight: '#ffffff',
        correctLevel: window.QRCode.CorrectLevel.M
      });
    } catch (e) {
      box.innerHTML = `
        <div style="padding:24px;color:#991b1b;font-weight:700;line-height:1.6">
          QR load nahi hua.<br>
          Neeche wale Pay button se payment karein.
        </div>
      `;
    }
  }

  function countdownStart(elementId, expiresAt, onExpire) {
    const box = document.getElementById(elementId);
    if (!box || !expiresAt) return;

    if (countdownTimer) clearInterval(countdownTimer);

    function update() {
      const bachaSamay =
        new Date(expiresAt).getTime() - Date.now();

      if (bachaSamay <= 0) {
        clearInterval(countdownTimer);
        box.textContent = 'QR ka samay khatam ho gaya hai';
        box.style.color = '#dc2626';
        if (onExpire) onExpire();
        return;
      }

      const minute = Math.floor(bachaSamay / 60000);
      const second = Math.floor((bachaSamay % 60000) / 1000);

      box.textContent =
        'QR valid hai: ' + minute + ':' +
        String(second).padStart(2, '0') + ' minute';
    }

    update();
    countdownTimer = setInterval(update, 1000);
  }

  // payment = server se aaya directUpiPaymentInfo()
  // options.onPaidClaim = customer "Payment Kar Diya" dabaye tab chalega
  function paymentHtml(payment, options) {
    options = options || {};

    if (!payment || !payment.enabled) {
      return `
        <div style="background:#fef2f2;border:1.5px solid #fecaca;
          border-radius:15px;padding:15px;color:#991b1b;line-height:1.6">
          <b>UPI payment abhi chalu nahi hai</b><br>
          Counter par Cash/UPI payment karke owner ko batayein.
        </div>
      `;
    }

    return `
      <div style="text-align:center">
        <div style="font-size:42px">💳</div>
        <b style="font-size:22px">UPI Payment Karein</b>
        <div style="color:#64748b;line-height:1.6;margin:7px 0 14px">
          Paisa seedha <b>${esc(payment.upiName)}</b> ke account me jayega.
          Amount pehle se bhara hai.
        </div>

        <div style="background:#f0fdf4;border:1.5px solid #bbf7d0;
          border-radius:16px;padding:14px;margin-bottom:14px">
          <div style="font-size:13px;color:#166534;font-weight:800">
            PAYMENT AMOUNT
          </div>
          <div style="font-size:34px;font-weight:900;color:#14532d">
            ${paisa(payment.amount)}
          </div>
          <div style="font-size:12px;color:#64748b">
            Order: ${esc(payment.reference || '')}
          </div>
        </div>

        <div id="directUpiQr"
          style="width:250px;min-height:250px;margin:auto;background:#fff;
          border:1.5px solid #e2e8f0;border-radius:18px;padding:10px;
          display:grid;place-items:center"></div>

        <div id="directUpiCountdown"
          style="font-size:12px;font-weight:800;color:#b45309;margin:10px 0">
        </div>

        <a href="${esc(payment.paymentLink)}"
          style="display:block;background:#14532d;color:#fff;text-decoration:none;
          padding:16px;border-radius:14px;font-weight:900;font-size:16px">
          📱 UPI App Se ${paisa(payment.amount)} Pay Karein
        </a>

        <button type="button" onclick="DirectUPI.upiIdCopy('${esc(payment.upiId)}')"
          style="width:100%;padding:13px;margin-top:9px;background:#f1f5f9;
          color:#334155;border:1.5px solid #e2e8f0;border-radius:13px;font-weight:800">
          UPI ID Copy Karein: ${esc(payment.upiId)}
        </button>

        ${payment.utrRequired ? `
          <div style="text-align:left;margin-top:15px">
            <label style="font-weight:800;font-size:13px">
              Payment ke baad UTR / Reference Number *
            </label>
            <input id="directUpiUtr" maxlength="30"
              placeholder="UPI app me dikhne wala reference number"
              style="width:100%;padding:13px;margin-top:7px;border:1.5px solid #e2e8f0;
              border-radius:12px;box-sizing:border-box">
          </div>
        ` : `
          <div style="text-align:left;margin-top:15px">
            <label style="font-weight:800;font-size:13px">
              UTR / Reference Number (chahein to likhein)
            </label>
            <input id="directUpiUtr" maxlength="30"
              placeholder="Payment ke baad UPI app me milega"
              style="width:100%;padding:13px;margin-top:7px;border:1.5px solid #e2e8f0;
              border-radius:12px;box-sizing:border-box">
          </div>
        `}

        <button type="button" id="directUpiPaidBtn"
          style="width:100%;padding:15px;margin-top:12px;background:#2563eb;
          color:#fff;border:none;border-radius:14px;font-weight:900;font-size:15px">
          ✅ Maine Payment Kar Diya
        </button>

        <div style="font-size:12px;color:#64748b;line-height:1.6;margin-top:10px">
          Payment ke baad owner soundbox/bank alert dekhkar confirm karega.
          Confirm hote hi aapka order aage badhega.
        </div>
      </div>
    `;
  }

  function paymentStart(payment, options) {
    options = options || {};

    if (!payment || !payment.enabled) return;

    qrDikhao('directUpiQr', payment.qrText || payment.paymentLink);

    countdownStart(
      'directUpiCountdown',
      payment.expiresAt,
      options.onExpire
    );

    const paidBtn = document.getElementById('directUpiPaidBtn');

    if (paidBtn) {
      paidBtn.onclick = function () {
        const utr =
          document.getElementById('directUpiUtr')?.value.trim() || '';

        if (payment.utrRequired && utr.length < 6) {
          alert('Payment ka UTR/reference number likhein');
          return;
        }

        if (options.onPaidClaim) {
          options.onPaidClaim({
            utr,
            reference: payment.reference,
            amount: payment.amount
          });
        }
      };
    }
  }

  async function upiIdCopy(upiId) {
    try {
      await navigator.clipboard.writeText(upiId);
      alert('UPI ID copy ho gaya');
    } catch (e) {
      prompt('UPI ID copy karein', upiId);
    }
  }

  window.DirectUPI = {
    paymentHtml,
    paymentStart,
    qrDikhao,
    upiIdCopy
  };
})();