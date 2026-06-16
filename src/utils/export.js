// Export and Import utilities for SEIMEI Manager

/**
 * Exports data to a CSV file that is fully compatible with Microsoft Excel (with UTF-8 BOM)
 * @param {Array} headers - Array of column titles e.g. ['Nom', 'Prénom']
 * @param {Array} rows - Array of objects or arrays matching the headers
 * @param {string} filename - The target filename e.g. 'export_membres'
 */
export const exportToCSV = (headers, rows, filename) => {
  const delimiter = ';'; // Semicolon is the default separator for French Excel configurations
  
  const headerLine = headers.join(delimiter);
  
  const rowLines = rows.map(row => {
    return headers.map(header => {
      let value = row[header] !== undefined ? row[header] : '';
      // Sanitize value: escape quotes and handle linebreaks
      if (typeof value === 'string') {
        value = value.replace(/"/g, '""');
        if (value.includes(delimiter) || value.includes('\n') || value.includes('"')) {
          value = `"${value}"`;
        }
      }
      return value;
    }).join(delimiter);
  });
  
  const csvContent = [headerLine, ...rowLines].join('\n');
  
  // UTF-8 Byte Order Mark (BOM) to force Excel to read UTF-8 encoding correctly
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};

/**
 * Parses a CSV file client-side
 * @param {string} text - Raw CSV content
 * @returns {Array} List of member objects parsed
 */
export const parseCSVMembers = (text) => {
  // Try to determine separator (, or ;)
  let separator = ';';
  const firstLine = text.split('\n')[0];
  if (firstLine.includes(',') && !firstLine.includes(';')) {
    separator = ',';
  }
  
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  if (lines.length < 2) return [];
  
  // Clean headers (remove quotes, trim, handle BOM)
  const rawHeaders = lines[0].replace(/^\uFEFF/, '').split(separator).map(h => h.replace(/^["']|["']$/g, '').trim().toLowerCase());
  
  const parsedMembers = [];
  
  for (let i = 1; i < lines.length; i++) {
    // Basic CSV row splitter handling quotes
    const row = [];
    let insideQuote = false;
    let entry = '';
    
    for (let char of lines[i]) {
      if (char === '"') {
        insideQuote = !insideQuote;
      } else if (char === separator && !insideQuote) {
        row.push(entry.trim());
        entry = '';
      } else {
        entry += char;
      }
    }
    row.push(entry.trim());
    
    // Map columns to member structure
    const member = {
      nom: '',
      prenom: '',
      grade: 'Agent', // Default
      fonction: 'Agent de sécurité',
      dateEntree: new Date().toISOString().slice(0, 10),
      statut: 'Actif',
      telephone: '',
      email: '',
      observations: 'Importé via fichier CSV.'
    };
    
    rawHeaders.forEach((header, index) => {
      const val = row[index] ? row[index].replace(/^["']|["']$/g, '') : '';
      if (!val) return;
      
      if (header.includes('nom')) member.nom = val.toUpperCase();
      else if (header.includes('prénom') || header.includes('prenom')) member.prenom = val;
      else if (header.includes('grade')) member.grade = val;
      else if (header.includes('fonction')) member.fonction = val;
      else if (header.includes('entrée') || header.includes('entree') || header.includes('date')) member.dateEntree = val;
      else if (header.includes('statut')) member.statut = val;
      else if (header.includes('téléphone') || header.includes('telephone') || header.includes('tel')) member.telephone = val;
      else if (header.includes('email') || header.includes('mail')) member.email = val;
      else if (header.includes('observation')) member.observations = val;
    });
    
    if (member.nom && member.prenom) {
      parsedMembers.push(member);
    }
  }
  
  return parsedMembers;
};

/**
 * Generates and prints a styled document (Payslip, Summon letter, or Employee Profile)
 * @param {string} title - Window title
 * @param {string} htmlContent - Styled HTML payload
 */
export const printDocument = (title, htmlContent) => {
  const printWindow = window.open('', '_blank', 'width=800,height=900');
  if (!printWindow) {
    alert("Veuillez autoriser les fenêtres contextuelles (popups) pour imprimer le document.");
    return;
  }
  
  printWindow.document.write(`
    <html>
      <head>
        <title>${title}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
          body {
            font-family: 'Inter', sans-serif;
            color: #1e293b;
            background: #ffffff;
            margin: 0;
            padding: 40px;
            font-size: 14px;
            line-height: 1.5;
          }
          .container {
            max-width: 700px;
            margin: 0 auto;
          }
          .header-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 40px;
          }
          .header-logo {
            font-size: 24px;
            font-weight: 800;
            color: #0b132b;
            letter-spacing: 1.5px;
          }
          .header-meta {
            text-align: right;
            color: #64748b;
            font-size: 12px;
          }
          h1, h2, h3 {
            color: #0f172a;
          }
          .title-doc {
            text-align: center;
            font-size: 20px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 1px;
            border-bottom: 2px solid #0b132b;
            padding-bottom: 10px;
            margin-bottom: 30px;
          }
          .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 30px;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 20px;
            background: #f8fafc;
          }
          .info-group {
            margin-bottom: 10px;
          }
          .info-label {
            font-weight: 600;
            color: #475569;
            font-size: 12px;
            text-transform: uppercase;
            margin-bottom: 2px;
          }
          .info-value {
            font-size: 15px;
            color: #0f172a;
            font-weight: 500;
          }
          .data-table {
            width: 100%;
            border-collapse: collapse;
            margin: 30px 0;
          }
          .data-table th {
            background: #0b132b;
            color: #ffffff;
            text-align: left;
            padding: 10px 12px;
            font-weight: 600;
            font-size: 12px;
            text-transform: uppercase;
          }
          .data-table td {
            padding: 12px;
            border-bottom: 1px solid #e2e8f0;
          }
          .data-table tr.total-row td {
            font-weight: 700;
            background: #f1f5f9;
            border-top: 2px solid #0b132b;
            border-bottom: 2px solid #0b132b;
            font-size: 15px;
          }
          .text-right {
            text-align: right;
          }
          .letter-content {
            text-align: justify;
            margin: 40px 0;
            line-height: 1.8;
            font-size: 15px;
          }
          .signature-section {
            margin-top: 60px;
            display: flex;
            justify-content: space-between;
          }
          .signature-block {
            width: 200px;
            text-align: center;
          }
          .signature-line {
            margin-top: 50px;
            border-top: 1px solid #cbd5e1;
            padding-top: 5px;
            font-size: 12px;
            color: #64748b;
          }
          .badge {
            display: inline-block;
            padding: 3px 8px;
            border-radius: 9999px;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
          }
          .badge-actif { background: #dcfce7; color: #15803d; }
          .badge-suspendu { background: #fef9c3; color: #a16207; }
          .badge-demissionnaire { background: #f1f5f9; color: #475569; }
          .badge-exclu { background: #fee2e2; color: #b91c1c; }
          
          @media print {
            body {
              padding: 0;
            }
            .no-print {
              display: none;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <table class="header-table">
            <tr>
              <td class="header-logo">SEIMEI</td>
              <td class="header-meta">
                <strong>SEIMEI Manager System</strong><br>
                Ouagadougou, Burkina Faso<br>
                Date d'édition : ${new Date().toLocaleDateString('fr-FR')}
              </td>
            </tr>
          </table>
          ${htmlContent}
        </div>
        <script>
          window.onload = function() {
            window.print();
            // Optional: Close print tab after print dialog completes
            // window.close();
          }
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
};
