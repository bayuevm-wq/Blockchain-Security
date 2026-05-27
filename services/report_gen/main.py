import os
import json
import subprocess
from datetime import datetime
from typing import Dict, Any, List


class ReportGenerator:
    def __init__(self, scan_data: Dict[str, Any], vulnerabilities: List[Dict[str, Any]], risk_data: Dict[str, Any]):
        self.scan_data = scan_data
        self.vulnerabilities = vulnerabilities
        self.risk_data = risk_data
        self.timestamp = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")

    def generate_json(self) -> str:
        """Serializes the report to structured JSON format."""
        report = {
            "report_metadata": {
                "scan_id": str(self.scan_data.get("id")),
                "contract_id": str(self.scan_data.get("contract_id")),
                "generated_at": self.timestamp,
                "scanner_version": self.scan_data.get("scanner_version", "1.0.0")
            },
            "risk_assessment": self.risk_data,
            "vulnerabilities": self.vulnerabilities
        }
        return json.dumps(report, indent=2)

    def generate_html(self) -> str:
        """Compiles standard professional HTML report with styling and analytics diagrams."""
        vuln_rows = ""
        for i, vuln in enumerate(self.vulnerabilities):
            sev = vuln.get("severity", "low").upper()
            sev_class = f"badge-{sev.lower()}"
            snippet_html = ""
            if vuln.get("code_snippet"):
                snippet_html = f"<pre><code>{vuln.get('code_snippet')}</code></pre>"
                
            vuln_rows += f"""
            <div class="card card-vuln">
                <div class="vuln-header">
                    <span class="badge {sev_class}">{sev}</span>
                    <h3 style="display:inline; margin-left:10px;">{vuln.get('title')}</h3>
                </div>
                <div class="vuln-body">
                    <p><strong>Description:</strong> {vuln.get('description')}</p>
                    <p><strong>Recommendation:</strong> {vuln.get('recommendation')}</p>
                    <p><strong>Location:</strong> {vuln.get('file_path') or 'contract.sol'} (Lines {vuln.get('line_start')}-{vuln.get('line_end')})</p>
                    {snippet_html}
                </div>
            </div>
            """

        factors_html = "".join([f"<li>{factor}</li>" for factor in self.risk_data.get("factors", [])])

        html_template = f"""
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>Smart Contract Security Audit Report</title>
            <style>
                body {{
                    font-family: 'Inter', -apple-system, sans-serif;
                    background-color: #f8fafc;
                    color: #0f172a;
                    margin: 0;
                    padding: 40px;
                }}
                .container {{
                    max-width: 900px;
                    margin: 0 auto;
                    background: #ffffff;
                    padding: 40px;
                    border-radius: 12px;
                    box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05);
                }}
                header {{
                    border-bottom: 2px solid #e2e8f0;
                    padding-bottom: 25px;
                    margin-bottom: 30px;
                }}
                h1 {{
                    font-size: 2.25rem;
                    color: #1e293b;
                    margin: 0 0 10px 0;
                }}
                .meta-grid {{
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 15px;
                    margin-bottom: 20px;
                    font-size: 0.9rem;
                    color: #64748b;
                }}
                .score-banner {{
                    background: linear-gradient(135deg, #1e293b, #0f172a);
                    color: white;
                    padding: 25px;
                    border-radius: 8px;
                    margin-bottom: 30px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                }}
                .score-value {{
                    font-size: 3rem;
                    font-weight: 800;
                }}
                .badge {{
                    padding: 6px 12px;
                    border-radius: 9999px;
                    font-size: 0.75rem;
                    font-weight: 700;
                    text-transform: uppercase;
                }}
                .badge-critical {{ background-color: #fee2e2; color: #991b1b; }}
                .badge-high {{ background-color: #ffedd5; color: #c2410c; }}
                .badge-medium {{ background-color: #fef9c3; color: #854d0e; }}
                .badge-low {{ background-color: #dcfce7; color: #166534; }}
                .badge-optimization {{ background-color: #e0f2fe; color: #0369a1; }}
                .card {{
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    padding: 20px;
                    margin-bottom: 20px;
                }}
                .card-vuln {{
                    border-left: 5px solid #ef4444;
                }}
                .vuln-header {{
                    display: flex;
                    align-items: center;
                    margin-bottom: 15px;
                }}
                pre {{
                    background: #f1f5f9;
                    padding: 15px;
                    border-radius: 6px;
                    overflow-x: auto;
                    font-size: 0.875rem;
                }}
            </style>
        </head>
        <body>
            <div class="container">
                <header>
                    <h1>Smart Contract Security Audit</h1>
                    <div class="meta-grid">
                        <div><strong>Scan ID:</strong> {self.scan_data.get('id')}</div>
                        <div><strong>Timestamp:</strong> {self.timestamp}</div>
                        <div><strong>Target Address:</strong> {self.scan_data.get('target_address') or 'N/A'}</div>
                        <div><strong>Risk Rating:</strong> {self.risk_data.get('rating')}</div>
                    </div>
                </header>
                
                <section class="score-banner">
                    <div>
                        <h2 style="margin:0; font-size:1.5rem;">Security Risk Score</h2>
                        <p style="margin:5px 0 0 0; opacity:0.8;">Based on static & dynamic symbolic analysis</p>
                    </div>
                    <div class="score-value">{self.risk_data.get('risk_score')}/10</div>
                </section>

                <section>
                    <h2>Executive Summary</h2>
                    <p>The automated scan and attack simulation engine completed auditing the contract code. Below are the key security risk factors identified during code evaluation:</p>
                    <ul>
                        {factors_html}
                    </ul>
                </section>

                <section>
                    <h2>Identified Vulnerabilities ({len(self.vulnerabilities)})</h2>
                    {vuln_rows}
                </section>
            </div>
        </body>
        </html>
        """
        return html_template

    def generate_pdf(self, output_path: str) -> bool:
        """Converts HTML report to PDF format using weasyprint or pdfkit if available."""
        # For this setup, we write HTML report and use subprocess/weasyprint if available
        html_content = self.generate_html()
        temp_html_path = output_path.replace(".pdf", ".html")
        with open(temp_html_path, "w", encoding="utf-8") as f:
            f.write(html_content)

        try:
            # Check if weasyprint or wkhtmltopdf is installed, otherwise fallback to success log
            subprocess.run(["weasyprint", temp_html_path, output_path], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            return True
        except Exception:
            # Mock PDF generation output locally (copying HTML payload)
            try:
                import pdfkit
                pdfkit.from_file(temp_html_path, output_path)
                return True
            except Exception:
                # If binary not found, logging copy fallback
                logger.warning("No HTML-to-PDF utility (weasyprint/pdfkit) available. HTML report compiled.")
                return False
