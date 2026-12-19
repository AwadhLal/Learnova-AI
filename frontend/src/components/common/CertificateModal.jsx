import React from 'react';
import { X, Download, Printer, Award, ShieldCheck } from 'lucide-react';

const CertificateModal = ({ certificate, studentName, onClose }) => {
  if (!certificate) return null;

  const recipient = certificate.user?.name || studentName || 'Student';
  const courseTitle = certificate.course?.title || 'Course Completion';
  const issuedDate = new Date(certificate.issuedAt || certificate.createdAt || Date.now()).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const code = certificate.certificateCode;

  const handleDownloadPNG = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1130;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Outer & inner borders
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 14;
    ctx.strokeRect(42, 42, canvas.width - 84, canvas.height - 84);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.strokeRect(66, 66, canvas.width - 132, canvas.height - 132);

    // Top brand header
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(745, 130, 110, 8);

    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 34px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LEARNOVA', canvas.width / 2, 190);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 20px Inter, Arial, sans-serif';
    ctx.fillText('CERTIFICATE OF COMPLETION', canvas.width / 2, 245);

    // Presenter line
    ctx.fillStyle = '#475569';
    ctx.font = '24px Inter, Arial, sans-serif';
    ctx.fillText('This certifies that', canvas.width / 2, 360);

    // Recipient name
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 62px "Plus Jakarta Sans", Georgia, serif';
    ctx.fillText(recipient, canvas.width / 2, 450);

    // Underline below name
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(420, 480);
    ctx.lineTo(1180, 480);
    ctx.stroke();

    // Completion text
    ctx.fillStyle = '#475569';
    ctx.font = '24px Inter, Arial, sans-serif';
    ctx.fillText('has successfully completed all requirements for the course', canvas.width / 2, 555);

    // Course Title (wrap if long)
    ctx.fillStyle = '#1d4ed8';
    ctx.font = 'bold 40px "Plus Jakarta Sans", Arial, sans-serif';
    const words = courseTitle.split(' ');
    const lines = [];
    let currentLine = '';
    for (const w of words) {
      const test = currentLine ? `${currentLine} ${w}` : w;
      if (ctx.measureText(test).width > 1120) {
        lines.push(currentLine);
        currentLine = w;
      } else {
        currentLine = test;
      }
    }
    if (currentLine) lines.push(currentLine);

    lines.slice(0, 2).forEach((line, idx) => {
      ctx.fillText(line, canvas.width / 2, 635 + idx * 54);
    });

    // Bottom metadata
    const footerY = 930;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748b';
    ctx.font = '600 18px Inter, Arial, sans-serif';
    ctx.fillText('DATE ISSUED', 180, footerY - 34);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px Inter, Arial, sans-serif';
    ctx.fillText(issuedDate, 180, footerY);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(canvas.width / 2, footerY - 22, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Inter, Arial, sans-serif';
    ctx.fillText('VERIFIED', canvas.width / 2, footerY - 15);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748b';
    ctx.font = '600 18px Inter, Arial, sans-serif';
    ctx.fillText('CERTIFICATE ID', canvas.width - 180, footerY - 34);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(code, canvas.width - 180, footerY);

    const link = document.createElement('a');
    const safeCourse = courseTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    link.download = `Learnova-Certificate-${safeCourse}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handlePrintPDF = () => {
    const printWin = window.open('', '_blank', 'width=1000,height=750');
    if (!printWin) return;
    printWin.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Learnova Certificate - ${code}</title>
          <style>
            @page { size: landscape; margin: 12mm; }
            body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background: #fff; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
            .cert { width: 920px; padding: 56px; border: 10px solid #1e3a8a; outline: 2px solid #cbd5e1; outline-offset: -22px; text-align: center; box-sizing: border-box; }
            .brand { font-size: 20px; font-weight: 800; color: #1e3a8a; letter-spacing: 3px; }
            .subtitle { font-size: 13px; font-weight: 600; color: #64748b; letter-spacing: 2px; margin-top: 8px; }
            .lead { font-size: 16px; color: #475569; margin-top: 40px; }
            .name { font-size: 42px; font-weight: 700; color: #0f172a; margin: 14px auto; padding-bottom: 12px; border-bottom: 2px solid #cbd5e1; max-width: 560px; font-family: Georgia, serif; }
            .course-lead { font-size: 16px; color: #475569; margin-top: 24px; }
            .course { font-size: 26px; font-weight: 700; color: #1d4ed8; margin-top: 12px; }
            .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 64px; padding-top: 24px; border-top: 1px solid #e2e8f0; text-align: left; }
            .label { font-size: 11px; color: #64748b; font-weight: 600; letter-spacing: 1px; }
            .val { font-size: 15px; color: #0f172a; font-weight: 700; margin-top: 4px; }
            .code { font-family: monospace; }
          </style>
        </head>
        <body>
          <div class="cert">
            <div class="brand">LEARNOVA</div>
            <div class="subtitle">CERTIFICATE OF COMPLETION</div>
            <div class="lead">This certifies that</div>
            <div class="name">${recipient}</div>
            <div class="course-lead">has successfully completed all requirements for the course</div>
            <div class="course">${courseTitle}</div>
            <div class="footer">
              <div>
                <div class="label">DATE ISSUED</div>
                <div class="val">${issuedDate}</div>
              </div>
              <div style="text-align:right;">
                <div class="label">CERTIFICATE ID</div>
                <div class="val code">${code}</div>
              </div>
            </div>
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="surface-card w-full max-w-3xl rounded-2xl p-4 sm:p-6 shadow-2xl space-y-5 max-h-[92dvh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Course Completion Certificate</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
            aria-label="Close certificate preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Certificate Preview Card */}
        <div className="bg-white text-slate-900 rounded-xl border-4 border-blue-900 p-6 sm:p-10 text-center space-y-5 shadow-inner relative">
          <div className="border border-slate-200 rounded-lg p-5 sm:p-8 space-y-4">
            <div className="space-y-1">
              <div className="w-10 h-1 bg-blue-600 mx-auto mb-3 rounded-full" />
              <p className="text-sm font-extrabold tracking-[0.2em] text-blue-900 uppercase">Learnova</p>
              <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">Certificate of Completion</p>
            </div>

            <p className="text-xs sm:text-sm text-slate-500 pt-2">This certifies that</p>
            <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 font-serif border-b border-slate-200 pb-3 max-w-md mx-auto">
              {recipient}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">has successfully completed all requirements for</p>
            <h3 className="text-lg sm:text-2xl font-bold text-blue-700 max-w-lg mx-auto leading-snug">
              {courseTitle}
            </h3>

            <div className="pt-6 mt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">Date Issued</span>
                <span className="text-xs sm:text-sm font-bold text-slate-800">{issuedDate}</span>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                <ShieldCheck className="w-4 h-4" /> Verified
              </div>

              <div className="sm:text-right">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">Certificate ID</span>
                <span className="text-xs sm:text-sm font-mono font-bold text-slate-800">{code}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Download Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={handlePrintPDF}
            className="px-4 py-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Printer className="w-4 h-4" /> Print / Save as PDF
          </button>
          <button
            type="button"
            onClick={handleDownloadPNG}
            className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" /> Download Certificate (PNG)
          </button>
        </div>
      </div>
    </div>
  );
};

export default CertificateModal;
