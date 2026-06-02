import { useState, useEffect } from 'react';
import { callApi, apibaseurl } from '../lib';
import './TokenPage.css';

const TokenPage = ({ onClose }) => {
    const [field1, setField1] = useState('');
    const [field2, setField2] = useState('');
    const [field3, setField3] = useState('');
    const [token, setToken] = useState('');
    const [analysis, setAnalysis] = useState(null);
    const [isProgress, setIsProgress] = useState(false);
    const [copied, setCopied] = useState(false);
    const [tokenVisible, setTokenVisible] = useState(false);

    function generateToken() {
        setIsProgress(true);
        const payload = { field1, field2, field3 };
        callApi('POST', apibaseurl + '/authservice/generate-jwt', payload, null, (res) => {
            setIsProgress(false);
            // Accept common shapes: { jwt } or { token } or raw string
            if (res && (res.jwt || res.token)) setToken(res.jwt || res.token);
            else if (typeof res === 'string') setToken(res);
            else setToken(JSON.stringify(res || {}));
            setAnalysis(null);
        });
    }

    function analyzeToken(tkn) {
        setIsProgress(true);
        // Send token in header using callApi's jwtToken parameter
        callApi('POST', apibaseurl + '/authservice/analyze-token', null, null, (res) => {
            setIsProgress(false);
            setAnalysis(res);
        }, tkn || token);
    }

    function sendWrongToken() {
        const base = token || 'this_is_a_dummy_token';
        // simple mutation to create an invalid token
        const wrong = base.split('').reverse().join('') + 'x';
        analyzeToken(wrong);
    }

    function copyToken() {
        if (!token) return;
        try {
            navigator.clipboard.writeText(token);
            setCopied(true);
            setTimeout(()=>setCopied(false), 1800);
        } catch (e) {
            // fallback
            const ta = document.createElement('textarea');
            ta.value = token;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            setCopied(true);
            setTimeout(()=>setCopied(false), 1800);
        }
    }

    useEffect(()=>{
        if(token) {
            setTokenVisible(false);
            // trigger animation restart
            requestAnimationFrame(()=>{
                setTokenVisible(true);
            });
        } else {
            setTokenVisible(false);
        }
    }, [token]);

    return (
        <div className="token-page">
            <div className="token-panel">
                <div className="token-header">
                    <h2>Token Generator / Analyzer</h2>
                    <button className="close-btn" onClick={onClose}>Close</button>
                </div>

                <div className="token-body">
                    <div className="token-grid">
                        <div className="input-column">
                            <label>Value 1</label>
                            <input className="tp-input" value={field1} onChange={e=>setField1(e.target.value)} />

                            <label>Value 2</label>
                            <input className="tp-input" value={field2} onChange={e=>setField2(e.target.value)} />

                            <label>Value 3</label>
                            <input className="tp-input" value={field3} onChange={e=>setField3(e.target.value)} />

                            <div className="tp-actions">
                                <button onClick={generateToken} disabled={isProgress}>{isProgress ? <span className="tp-spinner"/> : 'Generate JWT'}</button>
                                <button onClick={() => analyzeToken()} disabled={!token || isProgress}>Analyze Current Token</button>
                                <button onClick={sendWrongToken} disabled={isProgress}>Send Wrong Token</button>
                            </div>
                        </div>

                        <div className="result-column">
                            <div className="result-header">
                                <h4 style={{margin:0}}>JWT Token</h4>
                                <div style={{display:'flex',alignItems:'center',gap:8}}>
                                    <button onClick={copyToken} style={{height:28,padding:'4px 8px',borderRadius:6}}>Copy</button>
                                    <span className={copied ? 'copy-badge show' : 'copy-badge'}>{copied ? 'Copied!' : ''}</span>
                                </div>
                            </div>

                            <textarea readOnly className={tokenVisible ? 'tp-token visible' : 'tp-token'} value={token} />

                            <h4 style={{marginTop:12}}>Analysis / Server Response</h4>
                            <pre className={analysis ? 'tp-analysis show' : 'tp-analysis'}>{analysis ? JSON.stringify(analysis, null, 2) : 'No analysis yet'}</pre>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default TokenPage;
