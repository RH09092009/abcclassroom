interface InvoiceData {
  invoiceNumber: string;
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  amount: number;
  date: string;
}

export function generateInvoicePDF(data: InvoiceData) {
  const { invoiceNumber, studentName, studentEmail, courseTitle, amount, date } = data;

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Invoice ${invoiceNumber}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1e293b; padding: 40px; }
  .invoice { max-width: 700px; margin: 0 auto; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 30px; border-bottom: 2px solid #1f43f5; }
  .logo { font-size: 24px; font-weight: 800; color: #1f43f5; }
  .logo span { color: #1e293b; }
  .invoice-meta { text-align: right; }
  .invoice-meta h1 { font-size: 32px; font-weight: 800; color: #1e293b; }
  .invoice-meta .number { font-size: 14px; color: #64748b; margin-top: 4px; }
  .bill-to { padding: 30px 0; }
  .bill-to h3 { font-size: 12px; text-transform: uppercase; color: #64748b; letter-spacing: 1px; margin-bottom: 8px; }
  .bill-to p { font-size: 16px; font-weight: 600; }
  .bill-to .email { font-size: 14px; color: #64748b; font-weight: 400; }
  .items { width: 100%; border-collapse: collapse; margin-top: 20px; }
  .items th { background: #f1f5f9; padding: 12px 16px; text-align: left; font-size: 12px; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px; }
  .items td { padding: 16px; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
  .total { display: flex; justify-content: flex-end; margin-top: 30px; }
  .total-box { width: 300px; }
  .total-row { display: flex; justify-content: space-between; padding: 8px 0; font-size: 14px; }
  .total-row.grand { border-top: 2px solid #1f43f5; margin-top: 8px; padding-top: 16px; font-size: 20px; font-weight: 800; color: #1f43f5; }
  .footer { margin-top: 50px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center; }
  .footer p { font-size: 12px; color: #64748b; }
  .status-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; background: #d1fae5; color: #047857; font-size: 12px; font-weight: 700; margin-top: 8px; }
  .date { font-size: 14px; color: #64748b; margin-top: 4px; }
</style>
</head>
<body>
  <div class="invoice">
    <div class="header">
      <div>
        <div class="logo">ABC<span> CLASSROOM</span></div>
        <p style="font-size: 13px; color: #64748b; margin-top: 8px;">Premium Online Learning Platform</p>
      </div>
      <div class="invoice-meta">
        <h1>INVOICE</h1>
        <div class="number">${invoiceNumber}</div>
        <div class="date">Date: ${new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
        <div class="status-badge">PAID</div>
      </div>
    </div>
    <div class="bill-to">
      <h3>Billed To</h3>
      <p>${studentName}</p>
      <p class="email">${studentEmail}</p>
    </div>
    <table class="items">
      <thead>
        <tr>
          <th>Description</th>
          <th style="text-align: right;">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Course Enrollment: ${courseTitle}</td>
          <td style="text-align: right; font-weight: 600;">৳${amount.toLocaleString('en-US')}</td>
        </tr>
      </tbody>
    </table>
    <div class="total">
      <div class="total-box">
        <div class="total-row">
          <span>Subtotal</span>
          <span>৳${amount.toLocaleString('en-US')}</span>
        </div>
        <div class="total-row">
          <span>Discount</span>
          <span>৳0</span>
        </div>
        <div class="total-row grand">
          <span>Total Paid</span>
          <span>৳${amount.toLocaleString('en-US')}</span>
        </div>
      </div>
    </div>
    <div class="footer">
      <p>Thank you for choosing ABC CLASSROOM!</p>
      <p style="margin-top: 4px;">This is a computer-generated invoice and does not require a signature.</p>
      <p style="margin-top: 8px;">© ${new Date().getFullYear()} ABC CLASSROOM. All rights reserved.</p>
    </div>
  </div>
  <script>
    window.onload = function() { window.print(); };
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (!win) {
    // Fallback: download as HTML file
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoiceNumber}.html`;
    a.click();
  }
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
