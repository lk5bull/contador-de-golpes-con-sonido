import React, { useState, useEffect, useRef } from 'react';

// Umbral de amplitud. Ajusta este valor con pruebas. 
// Un valor de 150 es un buen punto de partida.

// Tiempo en milisegundos para evitar contar el mismo golpe varias veces.
const DEBOUNCE_TIME = 100; 

const PunchCounter = () => {
    const [count, setCount] = useState(0);
    const [isCounting, setIsCounting] = useState(false);
    const [threshold, setThreshold] = useState(150); 
    
    // Referencias para el estado del audio
    const audioContextRef = useRef(null);
    const analyserRef = useRef(null);
    const dataArrayRef = useRef(null);
    const streamRef = useRef(null);
    const lastHitTime = useRef(0);

    // useEffect para manejar el inicio y detención del audio
    useEffect(() => {
        if (isCounting) {
            setupAudio();
        } else {
            stopAudio();
        }

        return () => {
            stopAudio(); // Limpiar al desmontar el componente
        };
    }, [isCounting]);

    // Función para configurar y analizar el audio
    const setupAudio = async () => {
        try {
            // Solicita acceso al micrófono
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            // Crea los nodos de audio
            audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
            analyserRef.current = audioContextRef.current.createAnalyser();
            analyserRef.current.fftSize = 256; 
            
            const source = audioContextRef.current.createMediaStreamSource(stream);
            source.connect(analyserRef.current);

            const bufferLength = analyserRef.current.frequencyBinCount;
            dataArrayRef.current = new Uint8Array(bufferLength);
            
            // Inicia el bucle de análisis
            analyzeSound();
        } catch (err) {
            console.error('Error al acceder al micrófono:', err);
            setIsCounting(false);
        }
    };

    // Función para detener el audio y limpiar los recursos
    const stopAudio = () => {
        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
    };

    // Bucle para analizar el sonido en cada frame
    const analyzeSound = () => {
        if (!isCounting || !analyserRef.current || !dataArrayRef.current) return;

        analyserRef.current.getByteTimeDomainData(dataArrayRef.current);
        let maxAmplitude = 0;
        
        for (let i = 0; i < dataArrayRef.current.length; i++) {
            const value = Math.abs(dataArrayRef.current[i] - 128);
            if (value > maxAmplitude) {
                maxAmplitude = value;
            }
        }

        const now = Date.now();
        // Usamos el valor del estado 'threshold' en la condición
        if (maxAmplitude > threshold && (now - lastHitTime.current) > DEBOUNCE_TIME) {
            setCount(prevCount => prevCount + 1);
            lastHitTime.current = now;
        }
        
        requestAnimationFrame(analyzeSound);
    };

    const startCounting = () => {
        setCount(0); // Reinicia el conteo al iniciar
        setIsCounting(true);
    };

    const stopCounting = () => {
        setIsCounting(false);
    };

    return (
    <div style={{ textAlign: 'center', fontFamily: 'sans-serif', maxWidth: '400px', margin: 'auto' }}>
        <h1>Contador de Golpes de Boxeo 🥊</h1>
        
        <p style={{ fontSize: '3rem', margin: '20px 0' }}>{count}</p>
        
        {!isCounting ? (
            <button 
                onClick={startCounting} 
                style={{ padding: '10px 20px', fontSize: '1rem', cursor: 'pointer', marginBottom: '20px' }}
            >
                Iniciar Conteo
            </button>
        ) : (
            <button 
                onClick={stopCounting} 
                style={{ padding: '10px 20px', fontSize: '1rem', cursor: 'pointer', backgroundColor: 'red', color: 'white', marginBottom: '20px' }}
            >
                Detener Conteo
            </button>
        )}

        {/* Sección del control de sensibilidad */}
        <div style={{ marginTop: '20px' }}>
            <label htmlFor="sensitivity-range">Sensibilidad: </label>
            <input 
                type="range"
                id="sensitivity-range"
                min="10" // Valor mínimo
                max="250" // Valor máximo. 255 es el límite de los datos de audio.
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                style={{ width: '100%' }}
            />
            <p>Valor actual: {threshold}</p>
            <p>Aumenta la sensibilidad si no se detectan golpes. Bájala si el ruido ambiental los activa.</p>
        </div>
        
    </div>
);
};

export default PunchCounter;