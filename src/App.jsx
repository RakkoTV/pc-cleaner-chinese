import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('cleaner');
  const [systemInfo, setSystemInfo] = useState(null);
  const [tempFiles, setTempFiles] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState(new Set());
  const [scanning, setScanning] = useState(false);
  const [cleaning, setCleaning] = useState(false);

  const [downloadsFiles, setDownloadsFiles] = useState([]);
  const [organizedFiles, setOrganizedFiles] = useState([]);
  const [organizing, setOrganizing] = useState(false);

  const [progress, setProgress] = useState({ current: 0, total: 0, message: '' });
  const [showProgress, setShowProgress] = useState(false);

  useEffect(() => {
    loadSystemInfo();
  }, []);

  const loadSystemInfo = async () => {
    if (window.electronAPI) {
      const info = await window.electronAPI.getSystemInfo();
      setSystemInfo(info);
    }
  };

  const scanTempFiles = async () => {
    setScanning(true);
    setShowProgress(true);
    setProgress({ current: 0, total: 100, message: '正在扫描临时文件...' });
    if (window.electronAPI) {
      const files = await window.electronAPI.getTempFiles();
      setTempFiles(files);
      setProgress({ current: 100, total: 100, message: `找到 ${files.length} 个文件！` });
    }
    setTimeout(() => {
      setScanning(false);
      setShowProgress(false);
    }, 500);
  };

  const toggleFileSelection = (filePath) => {
    const newSelected = new Set(selectedFiles);
    if (newSelected.has(filePath)) {
      newSelected.delete(filePath);
    } else {
      newSelected.add(filePath);
    }
    setSelectedFiles(newSelected);
  };

  const selectAllFiles = () => {
    setSelectedFiles(new Set(tempFiles.map(f => f.path)));
  };

  const deselectAllFiles = () => {
    setSelectedFiles(new Set());
  };

  const cleanFiles = async () => {
    setCleaning(true);
    setShowProgress(true);
    const filesToDelete = Array.from(selectedFiles);
    setProgress({ current: 0, total: filesToDelete.length, message: '正在删除文件...' });

    if (window.electronAPI) {
      const result = await window.electronAPI.deleteFiles(filesToDelete);

      for (let i = 0; i < filesToDelete.length; i++) {
        setProgress({
          current: i + 1,
          total: filesToDelete.length,
          message: `正在删除文件 ${i + 1} / ${filesToDelete.length}...`
        });
        await new Promise(resolve => setTimeout(resolve, 50));
      }

      setProgress({ current: filesToDelete.length, total: filesToDelete.length, message: `已删除 ${result.deleted} 个文件！` });

      setTimeout(() => {
        alert(`完成！已删除 ${result.deleted} 个文件。${result.errors} 个错误。`);
        setSelectedFiles(new Set());
        setCleaning(false);
        setShowProgress(false);
        scanTempFiles();
      }, 500);
    }
  };

  const scanDownloads = async () => {
    setScanning(true);
    setShowProgress(true);
    setProgress({ current: 0, total: 100, message: '正在扫描下载文件夹...' });
    if (window.electronAPI) {
      const downloadsPath = await window.electronAPI.getDownloadsFolder();
      const files = await window.electronAPI.getFilesInFolder(downloadsPath);
      setDownloadsFiles(files);
      setProgress({ current: 100, total: 100, message: `找到 ${files.length} 个文件！` });
    }
    setTimeout(() => {
      setScanning(false);
      setShowProgress(false);
    }, 500);
  };

  const organizeDownloads = async () => {
    setOrganizing(true);
    setShowProgress(true);
    const filesToOrganize = downloadsFiles.filter(f => {
      const ext = f.extension;
      return ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg', '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.txt', '.odt', '.mp4', '.avi', '.mkv', '.mov', '.wmv', '.mp3', '.wav', '.flac', '.ogg', '.exe', '.msi', '.zip', '.rar', '.7z'].includes(ext);
    });

    setProgress({ current: 0, total: filesToOrganize.length, message: '正在整理文件...' });

    if (window.electronAPI) {
      const downloadsPath = await window.electronAPI.getDownloadsFolder();
      const organized = [];

      for (let i = 0; i < filesToOrganize.length; i++) {
        const file = filesToOrganize[i];
        let targetFolder = downloadsPath;
        let category = '';

        const ext = file.extension;
        if (['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg'].includes(ext)) {
          targetFolder = `${downloadsPath}\\图片`;
          category = '图片';
        } else if (['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.txt', '.odt'].includes(ext)) {
          targetFolder = `${downloadsPath}\\文档`;
          category = '文档';
        } else if (['.mp4', '.avi', '.mkv', '.mov', '.wmv'].includes(ext)) {
          targetFolder = `${downloadsPath}\\视频`;
          category = '视频';
        } else if (['.mp3', '.wav', '.flac', '.ogg'].includes(ext)) {
          targetFolder = `${downloadsPath}\\音乐`;
          category = '音乐';
        } else if (['.exe', '.msi', '.zip', '.rar', '.7z'].includes(ext)) {
          targetFolder = `${downloadsPath}\\安装程序`;
          category = '安装程序';
        }

        setProgress({
          current: i + 1,
          total: filesToOrganize.length,
          message: `正在整理: ${file.name}`
        });

        if (category && file.path !== targetFolder) {
          const result = await window.electronAPI.organizeFile(file.path, targetFolder);
          if (result.success) {
            organized.push({ ...file, category, newPath: result.path });
          }
        }
      }

      setProgress({ current: filesToOrganize.length, total: filesToOrganize.length, message: `已整理 ${organized.length} 个文件！` });

      setTimeout(() => {
        setOrganizedFiles(organized);
        alert(`完成！已整理 ${organized.length} 个文件。`);
        setOrganizing(false);
        setShowProgress(false);
        scanDownloads();
      }, 500);
    }
  };

  const openFolder = async () => {
    if (window.electronAPI) {
      const path = await window.electronAPI.getDownloadsFolder();
      await window.electronAPI.openFolder(path);
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>🇺🇾 电脑清理器＆整理工具</h1>
        <p className="subtitle">3次点击清理和整理您的电脑</p>
      </header>

      <nav className="tabs">
        <button
          className={`tab ${activeTab === 'cleaner' ? 'active' : ''}`}
          onClick={() => setActiveTab('cleaner')}
        >
          🧹 清理器
        </button>
        <button
          className={`tab ${activeTab === 'organizer' ? 'active' : ''}`}
          onClick={() => setActiveTab('organizer')}
        >
          📁 整理工具
        </button>
        <button
          className={`tab ${activeTab === 'info' ? 'active' : ''}`}
          onClick={() => setActiveTab('info')}
        >
          ℹ️ 系统
        </button>
      </nav>

      <main className="content">
        {showProgress && (
          <div className="progress-overlay">
            <div className="progress-container">
              <div className="progress-header">
                <span className="progress-message">{progress.message}</span>
                <span className="progress-percentage">
                  {progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0}%
                </span>
              </div>
              <div className="progress-bar-bg">
                <div
                  className="progress-bar-fill"
                  style={{
                    width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%`
                  }}
                />
              </div>
              <div className="progress-details">
                {progress.current} / {progress.total}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'cleaner' && (
          <div className="tab-content">
            <div className="info-box">
              <h3>临时文件</h3>
              <p>临时文件占用不必要的空间，可能会使您的电脑变慢。</p>
            </div>

            {tempFiles.length > 0 && (
              <div className="selection-info">
                <span>已选择 {selectedFiles.size} / {tempFiles.length} 个文件</span>
                <span className="size">
                  {Array.from(selectedFiles).reduce((acc, path) => {
                    const file = tempFiles.find(f => f.path === path);
                    return acc + (file?.size || 0);
                  }, 0) > 0 &&
                    `${(Array.from(selectedFiles).reduce((acc, path) => {
                      const file = tempFiles.find(f => f.path === path);
                      return acc + (file?.size || 0);
                    }, 0) / 1024 / 1024).toFixed(2)} MB`
                  }
                </span>
              </div>
            )}

            <div className="actions">
              {!tempFiles.length ? (
                <button
                  className="btn btn-primary"
                  onClick={scanTempFiles}
                  disabled={scanning}
                >
                  {scanning ? '扫描中...' : '🔍 扫描临时文件'}
                </button>
              ) : (
                <>
                  <button className="btn btn-secondary" onClick={selectAllFiles}>
                    全选
                  </button>
                  <button className="btn btn-secondary" onClick={deselectAllFiles}>
                    取消选择
                  </button>
                  <button
                    className="btn btn-danger"
                    onClick={cleanFiles}
                    disabled={selectedFiles.size === 0 || cleaning}
                  >
                    {cleaning ? '删除中...' : `🗑️ 删除 ${selectedFiles.size} 个文件`}
                  </button>
                </>
              )}
            </div>

            {tempFiles.length > 0 && (
              <div className="file-list">
                {tempFiles.map((file) => (
                  <div
                    key={file.path}
                    className={`file-item ${selectedFiles.has(file.path) ? 'selected' : ''}`}
                    onClick={() => toggleFileSelection(file.path)}
                  >
                    <input
                      type="checkbox"
                      checked={selectedFiles.has(file.path)}
                      onChange={() => toggleFileSelection(file.path)}
                    />
                    <span className="file-name">{file.name}</span>
                    <span className="file-size">
                      {(file.size / 1024).toFixed(2)} KB
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'organizer' && (
          <div className="tab-content">
            <div className="info-box">
              <h3>下载整理工具</h3>
              <p>自动整理您的下载文件夹：图片、文档、视频、音乐和安装程序。</p>
            </div>

            {downloadsFiles.length > 0 && (
              <div className="stats">
                <span>找到 {downloadsFiles.length} 个文件</span>
              </div>
            )}

            <div className="actions">
              {!downloadsFiles.length ? (
                <button
                  className="btn btn-primary"
                  onClick={scanDownloads}
                  disabled={scanning}
                >
                  {scanning ? '扫描中...' : '🔍 扫描下载'}
                </button>
              ) : (
                <>
                  <button className="btn btn-secondary" onClick={scanDownloads}>
                    🔄 重新扫描
                  </button>
                  <button className="btn btn-secondary" onClick={openFolder}>
                    📂 打开文件夹
                  </button>
                  <button
                    className="btn btn-success"
                    onClick={organizeDownloads}
                    disabled={organizing}
                  >
                    {organizing ? '整理中...' : '📁 整理文件'}
                  </button>
                </>
              )}
            </div>

            {organizedFiles.length > 0 && (
              <div className="organized-list">
                <h4>已整理的文件:</h4>
                {organizedFiles.map((file, index) => (
                  <div key={index} className="organized-item">
                    <span className="category">{file.category}</span>
                    <span className="file-name">{file.name}</span>
                  </div>
                ))}
              </div>
            )}

            {downloadsFiles.length > 0 && (
              <div className="file-list">
                <h4>下载文件夹中的文件:</h4>
                {downloadsFiles.map((file) => (
                  <div key={file.path} className="file-item-small">
                    <span className="file-extension">{file.extension}</span>
                    <span className="file-name">{file.name}</span>
                    <span className="file-size">
                      {(file.size / 1024).toFixed(2)} KB
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'info' && (
          <div className="tab-content">
            <div className="info-grid">
              {systemInfo && (
                <>
                  <div className="info-card">
                    <h4>系统</h4>
                    <p><strong>平台:</strong> {systemInfo.platform}</p>
                    <p><strong>架构:</strong> {systemInfo.arch}</p>
                    <p><strong>主机名:</strong> {systemInfo.hostname}</p>
                  </div>

                  <div className="info-card">
                    <h4>内存</h4>
                    <p><strong>总计:</strong> {systemInfo.totalmem} GB</p>
                    <p><strong>空闲:</strong> {systemInfo.freemem} GB</p>
                    <p><strong>已用:</strong> {(systemInfo.totalmem - systemInfo.freemem).toFixed(1)} GB</p>
                  </div>

                  <div className="info-card">
                    <h4>文件夹</h4>
                    <p><strong>主目录:</strong> {systemInfo.homedir}</p>
                    <p><strong>临时:</strong> {systemInfo.tmpdir}</p>
                  </div>
                </>
              )}
            </div>

            <div className="info-box">
              <h3>关于电脑清理器</h3>
              <p>此应用程序专为需要简单安全的解决方案来清理和整理电脑的用户而设计。</p>
              <ul>
                <li>✅ 无广告或恶意软件</li>
                <li>✅ 100% 中文界面</li>
                <li>✅ 简单的3次点击操作</li>
                <li>✅ 免费</li>
              </ul>
            </div>

            <div className="social-section">
              <h3>👨‍💻 与开发者联系</h3>
              <p>在社交媒体上关注我，获取更多项目和技术内容：</p>
              <div className="social-grid">
                <a href="https://github.com/RakkoTV" target="_blank" rel="noopener noreferrer" className="social-card github">
                  <span className="social-icon">🐙</span>
                  <span className="social-name">GitHub</span>
                  <span className="social-handle">@RakkoTV</span>
                  <span className="social-stats">⭐ 3 Stars</span>
                </a>

                <a href="https://www.linkedin.com/in/ramiro-silva/" target="_blank" rel="noopener noreferrer" className="social-card linkedin">
                  <span className="social-icon">💼</span>
                  <span className="social-name">LinkedIn</span>
                  <span className="social-handle">@ramiro-silva</span>
                  <span className="social-stats">👥 449 位联系人</span>
                </a>

                <a href="https://www.instagram.com/Rakko.Tech" target="_blank" rel="noopener noreferrer" className="social-card instagram">
                  <span className="social-icon">📸</span>
                  <span className="social-name">Instagram</span>
                  <span className="social-handle">@Rakko.Tech</span>
                  <span className="social-stats">👥 6666 位关注者</span>
                </a>

                <a href="https://www.twitch.tv/RakkoTech" target="_blank" rel="noopener noreferrer" className="social-card twitch">
                  <span className="social-icon">🎮</span>
                  <span className="social-name">Twitch</span>
                  <span className="social-handle">@RakkoTech</span>
                  <span className="social-stats">👥 8800 位关注者</span>
                </a>

                <a href="https://www.x.com/RakkoTech" target="_blank" rel="noopener noreferrer" className="social-card x">
                  <span className="social-icon">✖️</span>
                  <span className="social-name">X</span>
                  <span className="social-handle">@RakkoTech</span>
                  <span className="social-stats">👥 245 位关注者</span>
                </a>

                <a href="https://www.threads.net/@rakko.tech" target="_blank" rel="noopener noreferrer" className="social-card threads">
                  <span className="social-icon">🧵</span>
                  <span className="social-name">Threads</span>
                  <span className="social-handle">@rakko.tech</span>
                  <span className="social-stats">👥 125 位关注者</span>
                </a>

                <a href="https://bsky.app/profile/rakkotech.bsky.social" target="_blank" rel="noopener noreferrer" className="social-card bluesky">
                  <span className="social-icon">🦋</span>
                  <span className="social-name">BlueSky</span>
                  <span className="social-handle">@rakkotech.bsky.social</span>
                  <span className="social-stats">👥 2 位关注者</span>
                </a>

                <a href="https://www.facebook.com/RakkoTech" target="_blank" rel="noopener noreferrer" className="social-card facebook">
                  <span className="social-icon">👍</span>
                  <span className="social-name">Facebook</span>
                  <span className="social-handle">@RakkoTech</span>
                  <span className="social-stats">👥 2100 位关注者</span>
                </a>

                <a href="https://www.youtube.com/@RakkoTech" target="_blank" rel="noopener noreferrer" className="social-card youtube">
                  <span className="social-icon">📺</span>
                  <span className="social-name">YouTube</span>
                  <span className="social-handle">@RakkoTech</span>
                  <span className="social-stats">👥 131 位订阅者</span>
                </a>

                <a href="https://www.tiktok.com/RakkoTech" target="_blank" rel="noopener noreferrer" className="social-card tiktok">
                  <span className="social-icon">🎵</span>
                  <span className="social-name">TikTok</span>
                  <span className="social-handle">@RakkoTech</span>
                  <span className="social-stats">👥 35 位关注者</span>
                </a>

                <a href="https://kick.com/rakkotech/about" target="_blank" rel="noopener noreferrer" className="social-card kick">
                  <span className="social-icon">⚽</span>
                  <span className="social-name">Kick</span>
                  <span className="social-handle">@rakkotech</span>
                  <span className="social-stats">👥 0 位关注者</span>
                </a>
              </div>

              <div className="donation-section">
                <h4>❤️ 支持项目</h4>
                <p>如果您喜欢此应用程序，请考虑捐赠以继续开发：</p>
                <a
                  href="https://www.paypal.com/cgi-bin/webscr?cmd=_donations&business=ramiro.silva.1993%40gmail.com&item_name=PC+Cleaner+Donation&currency_code=USD"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="donation-button"
                >
                  <span className="donation-icon">💳</span>
                  <span className="donation-text">通过PayPal捐赠</span>
                  <span className="donation-heart">❤️</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
