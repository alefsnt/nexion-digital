import codecs
with codecs.open('index.html', 'r', 'utf-8') as f:
    lines = f.readlines()

clean_lines = lines[:-1]

missing_html = """
    <!-- Nexo Sealed Animation Overlay -->
    <div id="anim-nexo-sealed" class="fixed inset-0 bg-black/95 z-[9999] flex flex-col items-center justify-center hidden opacity-0 transition-opacity duration-1000">
        <div class="relative flex items-center justify-center mb-12 scale-0 transition-transform duration-1000 ease-out" id="anim-nexo-icon">
            <div class="absolute w-64 h-64 bg-cyan-500/30 rounded-full blur-3xl animate-pulse"></div>
            <div class="absolute w-48 h-48 bg-fuchsia-500/40 rounded-full blur-2xl animate-pulse" style="animation-delay: 500ms;"></div>
            <div class="relative z-10 text-9xl text-white drop-shadow-[0_0_25px_rgba(34,211,238,0.8)]">
                <i class="fas fa-cube animate-spin-slow"></i>
                <i class="fas fa-gem absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-5xl text-cyan-200 drop-shadow-[0_0_10px_#fff]"></i>
            </div>
            <div class="absolute w-64 h-64 border-2 border-cyan-400/50 rounded-full border-dashed animate-spin-slow"></div>
            <div class="absolute w-80 h-80 border border-fuchsia-400/30 rounded-full animate-reverse-spin-slow"></div>
        </div>
        <h1 class="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-fuchsia-300 mb-4 tracking-widest uppercase drop-shadow-lg scale-0 transition-transform duration-1000 delay-300 ease-out" id="anim-nexo-title">Nexo Selado</h1>
        <p class="text-cyan-100 text-xl md:text-2xl font-medium tracking-wide opacity-0 transition-opacity duration-1000 delay-700" id="anim-nexo-subtitle">A harmonia foi restaurada na região.</p>
    </div>

    <script src="script.js?v=17"></script>
</body>
</html>
"""

with codecs.open('index.html', 'w', 'utf-8') as f:
    f.writelines(clean_lines)
    f.write(missing_html)
