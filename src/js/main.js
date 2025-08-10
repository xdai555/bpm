// 节拍器应用主逻辑
document.addEventListener('DOMContentLoaded', function() {
    // 获取DOM元素
    const bpmSlider = document.getElementById('bpm');
    const bpmValue = document.getElementById('bpm-value');
    const runningPresetsContainer = document.getElementById('running-presets');
    const cyclingPresetsContainer = document.getElementById('cycling-presets');
    const playButton = document.getElementById('play-btn');
    const increaseBpmButton = document.getElementById('increase-bpm');
    const decreaseBpmButton = document.getElementById('decrease-bpm');
    const soundButtons = document.querySelectorAll('.sound-btn');
    
    // 默认预设值
    const presets = {
        running: [160, 170, 180],
        cycling: [70, 80, 90]
    };
    
    // 音频上下文（单例模式）
    let audioContext = null;
    
    // 节拍器状态
    let isPlaying = false;
    let currentBpm = 180;
    let intervalId = null;
    let currentSound = 'sine'; // 确保与HTML中的默认按钮匹配
    
    // 初始化应用
    function init() {
        // 创建音频上下文
        initAudioContext();
        
        // 设置事件监听器
        setupEventListeners();
        
        // 初始化预设按钮
        updatePresets();
        
        // 初始化BPM值
        currentBpm = parseInt(bpmSlider.value);
        bpmValue.textContent = currentBpm;
        
        // 更新播放按钮的ARIA状态
        updatePlayButtonAria();
    }
    
    // 初始化音频上下文
    function initAudioContext() {
        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.error('Failed to create audio context:', e);
        }
    }
    
    // 设置事件监听器
    function setupEventListeners() {
        // BPM滑块事件监听器
        bpmSlider.addEventListener('input', function() {
            setBpm(parseInt(this.value));
        });
        
        // 播放按钮事件监听器
        playButton.addEventListener('click', togglePlay);
        
        // 节拍调整按钮事件监听器
        increaseBpmButton.addEventListener('click', function() {
            adjustBpm(5);
        });
        
        decreaseBpmButton.addEventListener('click', function() {
            adjustBpm(-5);
        });
        
        // 声音选择按钮事件监听器
        soundButtons.forEach(button => {
            button.addEventListener('click', function() {
                selectSound(this);
            });
        });
    }
    
    // 选择声音类型
    function selectSound(button) {
        // 移除所有按钮的active类
        soundButtons.forEach(btn => btn.classList.remove('active'));
        
        // 为当前按钮添加active类
        button.classList.add('active');
        
        // 设置当前声音类型
        currentSound = button.dataset.sound;
        
        // 更新ARIA状态
        updateSoundButtonAria(button);
    }
    
    // 更新声音按钮的ARIA状态
    function updateSoundButtonAria(selectedButton) {
        soundButtons.forEach(button => {
            const isChecked = button === selectedButton;
            button.setAttribute('aria-checked', isChecked);
        });
    }
    
    // 调整BPM值
    function adjustBpm(change) {
        let newBpm = currentBpm + change;
        
        // 确保BPM值在有效范围内
        newBpm = Math.max(60, Math.min(220, newBpm));
        
        setBpm(newBpm);
    }
    
    // 创建预设按钮的通用函数
    function createPresetButton(bpm, container) {
        const button = document.createElement('button');
        button.className = 'preset-btn';
        button.textContent = bpm;
        button.setAttribute('aria-label', `设置节拍为 ${bpm} BPM`);
        button.addEventListener('click', () => setBpm(bpm));
        container.appendChild(button);
    }
    
    // 更新预设按钮
    function updatePresets() {
        // 清空现有按钮
        runningPresetsContainer.innerHTML = '';
        cyclingPresetsContainer.innerHTML = '';
        
        // 创建跑步预设按钮
        presets.running.forEach(bpm => {
            createPresetButton(bpm, runningPresetsContainer);
        });
        
        // 创建骑行预设按钮
        presets.cycling.forEach(bpm => {
            createPresetButton(bpm, cyclingPresetsContainer);
        });
    }
    
    // 设置BPM值
    function setBpm(bpm) {
        currentBpm = bpm;
        bpmSlider.value = bpm;
        bpmValue.textContent = bpm;
        
        // 更新ARIA描述信息
        bpmValue.setAttribute('aria-label', `当前节拍 ${bpm} BPM`);
        
        // 如果节拍器正在运行，更新节拍频率
        if (isPlaying) {
            restartMetronome();
        }
    }
    
    // 启动节拍播放的通用函数
    function startBeatPlayback() {
        // 计算节拍间隔（毫秒）
        const interval = 60000 / currentBpm;
        
        // 立即播放一次节拍
        playBeat();
        
        // 设置重复节拍
        intervalId = setInterval(playBeat, interval);
    }
    
    // 重启节拍器以应用新的BPM
    function restartMetronome() {
        // 停止当前节拍器
        if (intervalId) {
            clearInterval(intervalId);
            intervalId = null;
        }
        
        // 重新开始节拍器
        startBeatPlayback();
    }
    
    // 播放节拍声音
    function playBeat() {
        // 检查音频上下文是否可用
        if (!audioContext) {
            console.warn('Audio context is not available');
            return;
        }
        
        // 恢复音频上下文（浏览器可能需要用户交互后才能播放音频）
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
        
        // 创建一个简单的节拍声音
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = currentSound; // 使用当前选择的声音类型
        oscillator.frequency.value = 880; // A5音高
        
        // 设置音量包络
        gainNode.gain.setValueAtTime(0.5, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.1);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.1);
    }
    
    // 切换播放状态
    function togglePlay() {
        if (isPlaying) {
            stopMetronome();
        } else {
            startMetronome();
        }
    }
    
    // 开始节拍器
    function startMetronome() {
        if (isPlaying) return;
        
        isPlaying = true;
        playButton.textContent = '停止';
        playButton.classList.add('playing');
        playButton.setAttribute('aria-pressed', 'true');
        
        // 启动节拍播放
        startBeatPlayback();
    }
    
    // 停止节拍器
    function stopMetronome() {
        if (!isPlaying) return;
        
        isPlaying = false;
        playButton.textContent = '开始';
        playButton.classList.remove('playing');
        playButton.setAttribute('aria-pressed', 'false');
        
        if (intervalId) {
            clearInterval(intervalId);
            intervalId = null;
        }
    }
    
    // 更新播放按钮的ARIA状态
    function updatePlayButtonAria() {
        playButton.setAttribute('aria-pressed', isPlaying);
    }
    
    // 初始化应用
    init();
});