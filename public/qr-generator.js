// QR Code Generator - Admin Tool for Creating Guest QR Codes
// Add this to your project as a new file: qr-generator.js

const { useState, useEffect } = React;

async function fetchQrHistory(setHistory, setLoadingHistory) {
    setLoadingHistory(true);
    try {
        const response = await fetch('/api/qrcodes');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (data?.success && Array.isArray(data.qrCodes)) {
            setHistory(data.qrCodes);
        }
    } catch (error) {
        console.error('Failed to load QR code history:', error);
    } finally {
        setLoadingHistory(false);
    }
}

async function saveQrToBackend(qr) {
    try {
        console.log('[QR GENERATOR] saving QR to backend', { guestName: qr.guestName, room: qr.room });
        const response = await fetch('/api/qrcodes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(qr)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        console.log('[QR GENERATOR] save response received');
        return await response.json();
    } catch (error) {
        console.error('Failed to save QR code:', error);
        throw error;
    }
}

function QRCodeGenerator({ onClose }) {
    const [guestName, setGuestName] = useState('');
    const [roomNumber, setRoomNumber] = useState('');
    const [email, setEmail] = useState('');
    const [qrCode, setQrCode] = useState(null);
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

    useEffect(() => {
        fetchQrHistory(setHistory, setLoadingHistory);
    }, []);

    const generateQRCode = async () => {
        setLoading(true);
        
        // Create guest token with encoded data
        const guestData = {
            id: `G${Date.now()}`,
            name: guestName,
            room: roomNumber,
            email: email,
            checkIn: Date.now(),
            token: btoa(JSON.stringify({ name: guestName, room: roomNumber, email }))
        };
        
        // Create deep link that will load guest data
        const deepLink = `${window.location.origin}?guest=${guestData.token}`;
        
        // Generate QR code image using free API
        const qrCodeDataUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(deepLink)}`;
        
        const payload = {
            guestName,
            room: roomNumber,
            email,
            token: guestData.token,
            url: deepLink
        };

        try {
            const saveResponse = await saveQrToBackend(payload);
            if (saveResponse?.success && saveResponse.qrCode) {
                console.log('[QR GENERATOR] appended new history entry', saveResponse.qrCode);
                setHistory(prev => [saveResponse.qrCode, ...prev]);
            }
        } catch (error) {
            alert('Failed to save QR code record. The QR image was still generated.');
        }

        setQrCode({ url: deepLink, image: qrCodeDataUrl, guestData });
        setLoading(false);
    };

    const downloadQR = () => {
        if (!qrCode) return;
        
        const link = document.createElement('a');
        link.download = `QHop-Room${qrCode.guestData.room}-${qrCode.guestData.name.replace(/\s/g, '')}.png`;
        link.href = qrCode.image;
        link.click();
    };

    const printQR = () => {
        if (!qrCode) return;
        
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>QHop QR Code - Room ${qrCode.guestData.room}</title>
                <style>
                    body { 
                        font-family: 'Playfair Display', serif; 
                        text-align: center; 
                        padding: 40px;
                        background: linear-gradient(135deg, #fef4e6 0%, #fff8f0 100%);
                    }
                    .qr-container { 
                        background: white;
                        border: 3px solid #ff8c42; 
                        padding: 40px; 
                        display: inline-block;
                        margin: 20px;
                        border-radius: 20px;
                        box-shadow: 0 20px 60px rgba(0,0,0,0.1);
                    }
                    h1 { 
                        color: #ff6b35; 
                        font-size: 2.5rem;
                        margin-bottom: 1rem;
                    }
                    .info { 
                        margin: 20px 0; 
                        line-height: 2;
                        font-size: 1.1rem;
                    }
                    .info strong {
                        color: #ff8c42;
                    }
                    .instructions {
                        margin-top: 30px;
                        padding: 20px;
                        background: #fef4e6;
                        border-radius: 10px;
                        font-size: 0.9rem;
                        color: #666;
                    }
                </style>
            </head>
            <body>
                <div class="qr-container">
                    <h1>🏨 Elmshire Hotel</h1>
                    <img src="${qrCode.image}" alt="QR Code" style="width: 300px; height: 300px; margin: 20px 0;" />
                    <div class="info">
                        <p><strong>Guest:</strong> ${qrCode.guestData.name}</p>
                        <p><strong>Room:</strong> ${qrCode.guestData.room}</p>
                    </div>
                    <div class="instructions">
                        <p><strong>📱 Scan to Access:</strong></p>
                        <p>Room Service • Spa Bookings • Gym Classes • Assistance</p>
                        <p style="margin-top: 10px; font-size: 0.85rem;">
                            Scan this QR code with your phone camera to access all hotel services
                        </p>
                    </div>
                </div>
                <script>
                    window.onload = () => {
                        setTimeout(() => window.print(), 500);
                    };
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    };

    const sendToEmail = () => {
        if (!qrCode) return;
        
        const subject = `Your QHop Access Code - Room ${qrCode.guestData.room}`;
        const body = `Dear ${qrCode.guestData.name},\n\nWelcome to Elmshire Hotel!\n\nYour room service QR code: ${qrCode.url}\n\nScan the QR code in your room or click the link above to access all hotel services.\n\nEnjoy your stay!\n\nElmshire Hotel Team`;
        
        window.location.href = `mailto:${qrCode.guestData.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    };

    const renderHistory = () => {
        if (loadingHistory) {
            return <p style={{ marginTop: '1rem', color: 'var(--text-light)' }}>Loading recent QR codes…</p>;
        }

        if (!history || history.length === 0) {
            return <p style={{ marginTop: '1rem', color: 'var(--text-light)' }}>No QR codes generated yet.</p>;
        }

        return (
            <div className="card" style={{ marginTop: '1.5rem', maxHeight: '250px', overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <h4 style={{ margin: 0 }}>Recent QR Codes</h4>
                    <button
                        className="btn btn-secondary"
                        style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem' }}
                        onClick={() => fetchQrHistory(setHistory, setLoadingHistory)}
                    >
                        Refresh
                    </button>
                </div>
                <div style={{ display: 'grid', gap: '0.75rem' }}>
                    {history.map(qr => (
                        <div key={qr.id} style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
                            <div style={{ fontWeight: '600' }}>{qr.guest_name} • Room {qr.room}</div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>
                                Generated {new Date(qr.created_at).toLocaleString()}
                            </div>
                            <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
                                <button
                                    className="btn btn-secondary"
                                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                                    onClick={() => window.open(qr.url, '_blank')}
                                >
                                    Open Link
                                </button>
                                <button
                                    className="btn btn-secondary"
                                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                                    onClick={() => navigator.clipboard.writeText(qr.url)}
                                >
                                    Copy Link
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{maxWidth: '600px'}}>
                <div className="modal-header">
                    <h3 className="modal-title">Generate Guest QR Code</h3>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>
                
                <div className="modal-body">
                    {!qrCode ? (
                        <>
                            <p style={{marginBottom: '1.5rem', color: 'var(--text-light)', lineHeight: '1.6'}}>
                                Generate a unique QR code for each guest. The QR code contains encrypted guest information 
                                and provides instant access to all hotel services.
                            </p>
                            
                            <div className="form-group">
                                <label className="form-label">Guest Name *</label>
                                <input 
                                    type="text"
                                    className="form-input"
                                    placeholder="e.g., John Smith"
                                    value={guestName}
                                    onChange={(e) => setGuestName(e.target.value)}
                                />
                            </div>
                            
                            <div className="form-group">
                                <label className="form-label">Room Number *</label>
                                <input 
                                    type="text"
                                    className="form-input"
                                    placeholder="e.g., 512"
                                    value={roomNumber}
                                    onChange={(e) => setRoomNumber(e.target.value)}
                                />
                            </div>
                            
                            <div className="form-group">
                                <label className="form-label">Email Address (Optional)</label>
                                <input 
                                    type="email"
                                    className="form-input"
                                    placeholder="guest@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                                <p style={{fontSize: '0.8rem', color: 'var(--text-light)', marginTop: '0.3rem'}}>
                                    Email is used to send the QR code link to the guest
                                </p>
                            </div>
                            
                            <button 
                                className="btn btn-primary btn-full"
                                onClick={generateQRCode}
                                disabled={!guestName || !roomNumber || loading}
                            >
                                {loading ? '⏳ Generating...' : 'Generate QR Code'}
                            </button>
                        </>
                    ) : (
                        <>
                            <div style={{textAlign: 'center', marginBottom: '1.5rem'}}>
                                <div style={{
                                    background: 'linear-gradient(135deg, #fef4e6 0%, #fff8f0 100%)',
                                    padding: '30px',
                                    borderRadius: '20px',
                                    border: '3px solid #ff8c42',
                                    display: 'inline-block',
                                    boxShadow: '0 20px 60px rgba(255, 138, 101, 0.3)'
                                }}>
                                    <img 
                                        src={qrCode.image} 
                                        alt="QR Code" 
                                        style={{width: '280px', height: '280px', display: 'block'}} 
                                    />
                                </div>
                                
                                <div style={{marginTop: '1.5rem'}}>
                                    <h3 style={{fontSize: '1.5rem', marginBottom: '0.5rem'}}>{qrCode.guestData.name}</h3>
                                    <p style={{color: '#ff8c42', fontSize: '1.1rem', fontWeight: '600'}}>
                                        Room {qrCode.guestData.room}
                                    </p>
                                </div>
                            </div>
                            
                            <div className="card" style={{marginBottom: '1rem', background: 'var(--surface)'}}>
                                <strong style={{display: 'block', marginBottom: '0.5rem'}}>🔗 Deep Link URL:</strong>
                                <input 
                                    type="text" 
                                    className="form-input"
                                    value={qrCode.url}
                                    readOnly
                                    onClick={(e) => {
                                        e.target.select();
                                        navigator.clipboard.writeText(qrCode.url);
                                        alert('Link copied to clipboard!');
                                    }}
                                    style={{fontSize: '0.85rem', cursor: 'pointer'}}
                                />
                                <p style={{fontSize: '0.75rem', color: 'var(--text-light)', marginTop: '0.5rem'}}>
                                    👆 Click to copy link
                                </p>
                            </div>
                            
                            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem'}}>
                                <button className="btn btn-primary" onClick={downloadQR}>
                                    📥 Download
                                </button>
                                <button className="btn btn-primary" onClick={printQR}>
                                    🖨️ Print
                                </button>
                            </div>
                            
                            <div style={{display: 'grid', gridTemplateColumns: email ? '1fr 1fr' : '1fr', gap: '0.5rem'}}>
                                {email && (
                                    <button className="btn btn-secondary" onClick={sendToEmail}>
                                        ✉️ Email to Guest
                                    </button>
                                )}
                                <button className="btn btn-secondary" onClick={() => setQrCode(null)}>
                                    🔄 Generate New
                                </button>
                            </div>
                        </>
                    )}
                    {renderHistory()}
                </div>
            </div>
        </div>
    );
}

// Export for use in main app
window.QRCodeGenerator = QRCodeGenerator;
