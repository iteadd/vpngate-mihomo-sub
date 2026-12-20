const messages = {
  en: {
    browser: 'Server browser', readme: 'Readme', language: 'Language', subscription: 'Mihomo subscription',
    intro: 'Import this URL in Clash Verge Rev to receive updated servers and routing rules.', copyURL: 'Copy URL',
    guide: 'How to use this subscription', install: 'Download and install Clash Verge Rev.',
    importStep: 'Copy the URL above. In Profiles, paste it into the subscription URL field, then select Import.',
    activate: 'Activate the profile, switch to Rule mode and choose a server in Proxies → VPNGate-Test.',
    automaticGroups: 'In VPNGate-Test, choose VPNGate-Auto to favor low latency or VPNGate-Fallback to use the first available server in list order. Either option can change your exit country.',
    systemProxy: 'Turn on System Proxy for browsers that use system proxy settings. Global mode has its own selector. Choose VPNGate-Test inside GLOBAL to use the selection you made above.',
    diagram: 'Illustrated subscription setup guide', nodes: 'Public servers', refresh: 'Refresh list',
    search: 'Search servers', placeholder: 'Search by host, IP, country or operator', countryFilter: 'Filter by country or region',
    allCountries: 'All countries and regions', sort: 'Sort servers', highestScore: 'Highest score first', lowestLatency: 'Lowest latency first',
    fastest: 'Highest speed first', mostSessions: 'Most sessions first', longestUptime: 'Longest uptime first',
    export: 'Export Mihomo YAML', selectAll: 'Select all matching servers', country: 'Country / region', host: 'Host / IP',
    score: 'Score', ping: 'Latency', speed: 'Speed', sessions: 'Sessions', config: 'Config', close: 'Close',
    source: 'Source', ippureSource: 'IPPure', hostnameSource: 'hostname',
    ippureSourceHint: 'IPPure identified this as a residential IP with a risk score below 40.',
    hostnameSourceHint: 'IPPure was unavailable. Classified by HomeGuardian hostname rules, not confirmed by IPPure.',
    details: 'Server details', format: 'Export format', preview: 'Configuration preview', edit: 'Edit Mihomo YAML',
    copyConfig: 'Copy config', download: 'Download {ext}', view: 'View', selectServer: 'Select {ip}', viewServer: 'View config for {ip}',
    unknown: 'Unknown', loading: 'Loading servers…', noMatch: 'No matching servers. Try another search or filter.',
    none: 'No servers available.', updated: 'Updated {time}', loadError: 'Could not load the server list.',
    retry: 'Select Refresh list to try again.', network: 'Check your connection or try again later.', invalidData: 'The server returned an invalid list.',
    transport: 'Transport', uptime: 'Uptime', users: 'Total users', traffic: 'Total traffic', logs: 'Log retention',
    operator: 'Operator', notes: 'Notes', bulkStats: 'Selected {selected} · Exportable {count}',
    copiedConfig: 'Config copied', copiedURL: 'Subscription URL copied', manual: 'Text selected. Copy it manually.',
    decodeError: 'Unable to decode the OpenVPN profile.', skipped: 'This profile could not be converted to Mihomo.',
  },
  'zh-CN': {
    browser: '节点浏览器', readme: '使用文档', language: '语言', subscription: 'Mihomo 订阅',
    intro: '在 Clash Verge Rev 中导入此地址，获取最新节点和分流规则。', copyURL: '复制地址',
    guide: '如何使用订阅', install: '下载并安装 Clash Verge Rev。',
    importStep: '复制上方地址，打开「订阅」，粘贴到订阅链接输入框后点击「导入」。',
    activate: '启用新配置，切换到「规则」模式，在「代理 → VPNGate-Test」里选一个节点。',
    automaticGroups: '在 VPNGate-Test 里也可以选 VPNGate-Auto，优先使用延迟较低的节点，或选 VPNGate-Fallback，按列表顺序使用第一个可用节点。自动切换时，出口国家或地区可能改变。',
    systemProxy: '使用系统代理设置的浏览器需要开启「系统代理」。若切到「全局」模式，还要在独立的 GLOBAL 策略组里选择 VPNGate-Test，才能沿用上面的选择。',
    diagram: '订阅导入步骤图解', nodes: '公共节点', refresh: '刷新列表', search: '搜索节点',
    placeholder: '搜索主机、IP、国家或运营者', countryFilter: '按国家或地区筛选', allCountries: '全部国家和地区',
    sort: '节点排序', highestScore: '评分从高到低', lowestLatency: '延迟从低到高', fastest: '速度从高到低',
    mostSessions: '在线会话从多到少', longestUptime: '运行时间从长到短', export: '导出 Mihomo YAML',
    selectAll: '选择全部筛选结果', country: '国家 / 地区', host: '主机 / IP', score: '评分', ping: '延迟', speed: '速度',
    sessions: '在线会话', config: '配置', close: '关闭', details: '节点详情', format: '导出格式', preview: '配置预览',
    source: '来源', ippureSource: 'IPPure', hostnameSource: 'hostname',
    ippureSourceHint: 'IPPure 判定为住宅 IP，且风险分低于 40。',
    hostnameSourceHint: 'IPPure 查询不可用，按 HomeGuardian 主机名规则推断；未经 IPPure 确认。',
    edit: '编辑 Mihomo YAML', copyConfig: '复制配置', download: '下载 {ext}', view: '查看', selectServer: '选择 {ip}',
    viewServer: '查看 {ip} 的配置', unknown: '未知', loading: '正在获取节点…', noMatch: '没有匹配的节点，请调整筛选条件。',
    none: '暂无节点。', updated: '更新于 {time}', loadError: '节点列表获取失败。', retry: '点击「刷新列表」重试。',
    network: '请检查网络连接或稍后重试。', invalidData: '服务返回的节点列表格式无效。', transport: '传输协议', uptime: '运行时间',
    users: '累计用户', traffic: '累计流量', logs: '日志保留', operator: '运营者', notes: '节点说明', bulkStats: '已选 {selected} 个节点，可导出 {count} 个',
    copiedConfig: '配置已复制', copiedURL: '订阅地址已复制', manual: '已选中文本，请手动复制。', decodeError: '无法解码 OpenVPN 配置。',
    skipped: '此配置无法转换为 Mihomo 节点。',
  },
  ja: {
    browser: 'サーバー一覧', readme: '利用ガイド', language: '言語', subscription: 'Mihomo サブスクリプション',
    intro: 'この URL を Clash Verge Rev にインポートすると、サーバー一覧とルーティングルールを更新できます。', copyURL: 'URL をコピー',
    guide: 'サブスクリプションの使い方', install: 'Clash Verge Rev をダウンロードしてインストールします。',
    importStep: '上の URL をコピーし、「プロファイル（Profiles）」のサブスクリプション URL 欄に貼り付けて「インポート（Import）」を選びます。',
    activate: 'プロファイルを有効にし、ルールモード（Rule）に切り替えます。「プロキシ（Proxies）」で VPNGate-Test グループからサーバーを選びます。',
    automaticGroups: 'VPNGate-Test では、遅延の小さいサーバーを優先する VPNGate-Auto、またはリスト順で最初に利用できるサーバーを使う VPNGate-Fallback も選べます。自動で切り替わると、接続元として表示される国が変わることがあります。',
    systemProxy: 'システムのプロキシ設定に従うブラウザーでは、「システムプロキシ」を有効にしてください。グローバルモードには独立した選択グループがあります。上の選択を使うには、GLOBAL で VPNGate-Test を選びます。',
    diagram: 'サブスクリプションの設定手順を示す図', nodes: '公開サーバー', refresh: '一覧を更新',
    search: 'サーバーを検索', placeholder: 'ホスト名、IP、国、運営者で検索', countryFilter: '国・地域で絞り込み',
    allCountries: 'すべての国・地域', sort: 'サーバーの並べ替え', highestScore: 'スコアが高い順', lowestLatency: '遅延が小さい順',
    fastest: '速度が速い順', mostSessions: 'セッション数が多い順', longestUptime: '稼働時間が長い順', export: 'Mihomo YAML をエクスポート',
    selectAll: '絞り込み結果のサーバーをすべて選択', country: '国・地域', host: 'ホスト / IP', score: 'スコア', ping: '遅延', speed: '速度',
    sessions: 'セッション数', config: '設定', close: '閉じる', details: 'サーバーの詳細', format: 'エクスポート形式',
    source: '判定元', ippureSource: 'IPPure', hostnameSource: 'hostname',
    ippureSourceHint: 'IPPure による住宅 IP 判定で、リスクスコアは 40 未満です。',
    hostnameSourceHint: 'IPPure を利用できなかったため、HomeGuardian のホスト名ルールで推定しています。IPPure では未確認です。',
    preview: '設定のプレビュー', edit: 'Mihomo YAML を編集', copyConfig: '設定をコピー', download: '{ext} をダウンロード',
    view: '表示', selectServer: '{ip} を選択', viewServer: '{ip} の設定を表示', unknown: '不明', loading: 'サーバー一覧を読み込み中…',
    noMatch: '一致するサーバーがありません。検索語や絞り込み条件を変更してください。', none: '利用可能なサーバーがありません。',
    updated: '最終更新 {time}', loadError: 'サーバー一覧を読み込めませんでした。', retry: '「一覧を更新」を選んで再試行してください。',
    network: 'ネットワーク接続を確認するか、しばらく待ってから再試行してください。', invalidData: 'サーバーから返された一覧の形式が正しくありません。',
    transport: '通信プロトコル', uptime: '稼働時間', users: '累計ユーザー数', traffic: '累計通信量', logs: 'ログの保存期間',
    operator: '運営者', notes: '備考', bulkStats: '選択中 {selected} 件 · エクスポート可能 {count} 件',
    copiedConfig: '設定をコピーしました', copiedURL: 'サブスクリプション URL をコピーしました', manual: 'テキストを選択しました。手動でコピーしてください。',
    decodeError: 'OpenVPN プロファイルをデコードできませんでした。', skipped: 'このプロファイルを Mihomo 形式に変換できませんでした。',
  },
  ko: {
    browser: '서버 목록', readme: '사용 안내', language: '언어', subscription: 'Mihomo 구독',
    intro: '이 URL을 Clash Verge Rev로 가져오면 최신 서버 목록과 라우팅 규칙을 받을 수 있습니다.', copyURL: 'URL 복사',
    guide: '구독 사용 방법', install: 'Clash Verge Rev를 다운로드해 설치합니다.',
    importStep: '위 URL을 복사합니다. 프로필(Profiles) 화면의 구독 URL 입력란에 붙여넣고 가져오기(Import)를 선택합니다.',
    activate: '프로필을 활성화하고 규칙(Rule) 모드로 전환합니다. 프록시(Proxies)의 VPNGate-Test 그룹에서 서버를 선택합니다.',
    automaticGroups: 'VPNGate-Test에서 지연 시간이 짧은 서버를 우선하는 VPNGate-Auto 또는 목록 순서대로 첫 번째로 사용 가능한 서버를 쓰는 VPNGate-Fallback을 선택할 수도 있습니다. 서버가 자동으로 바뀌면 접속 국가도 달라질 수 있습니다.',
    systemProxy: '시스템 프록시 설정을 따르는 브라우저에서는 시스템 프록시를 켜세요. 글로벌 모드는 별도의 선택 그룹을 사용합니다. 위에서 고른 설정을 쓰려면 GLOBAL에서 VPNGate-Test를 선택하세요.',
    diagram: '그림으로 보는 구독 설정 방법', nodes: '공개 서버', refresh: '목록 새로고침',
    search: '서버 검색', placeholder: '호스트, IP, 국가 또는 운영자로 검색', countryFilter: '국가 또는 지역으로 필터링',
    allCountries: '모든 국가 및 지역', sort: '서버 정렬', highestScore: '점수 높은 순', lowestLatency: '지연 시간 짧은 순',
    fastest: '속도 빠른 순', mostSessions: '세션 많은 순', longestUptime: '가동 시간 긴 순', export: 'Mihomo YAML 내보내기',
    selectAll: '검색 결과의 서버 모두 선택', country: '국가 / 지역', host: '호스트 / IP', score: '점수', ping: '지연 시간',
    speed: '속도', sessions: '세션 수', config: '설정', close: '닫기', details: '서버 세부 정보', format: '내보내기 형식',
    source: '판별 출처', ippureSource: 'IPPure', hostnameSource: 'hostname',
    ippureSourceHint: 'IPPure가 주거용 IP로 판별했으며 위험 점수가 40 미만입니다.',
    hostnameSourceHint: 'IPPure를 사용할 수 없어 HomeGuardian 호스트 이름 규칙으로 추정했습니다. IPPure의 확인을 받지 않았습니다.',
    preview: '설정 미리보기', edit: 'Mihomo YAML 편집', copyConfig: '설정 복사', download: '{ext} 다운로드',
    view: '보기', selectServer: '{ip} 선택', viewServer: '{ip} 설정 보기', unknown: '알 수 없음', loading: '서버 목록을 불러오는 중…',
    noMatch: '조건에 맞는 서버가 없습니다. 검색어나 필터를 바꿔 보세요.', none: '이용할 수 있는 서버가 없습니다.',
    updated: '마지막 업데이트 {time}', loadError: '서버 목록을 불러오지 못했습니다.', retry: '목록 새로고침을 선택해 다시 시도하세요.',
    network: '네트워크 연결을 확인하거나 잠시 후 다시 시도하세요.', invalidData: '서버에서 잘못된 형식의 목록을 반환했습니다.',
    transport: '전송 프로토콜', uptime: '가동 시간', users: '누적 사용자 수', traffic: '누적 트래픽', logs: '로그 보관 기간',
    operator: '운영자', notes: '비고', bulkStats: '선택한 서버 {selected}개 · 내보낼 수 있는 서버 {count}개',
    copiedConfig: '설정을 복사했습니다', copiedURL: '구독 URL을 복사했습니다', manual: '텍스트를 선택했습니다. 직접 복사해 주세요.',
    decodeError: 'OpenVPN 프로필을 디코딩할 수 없습니다.', skipped: '이 프로필을 Mihomo 형식으로 변환할 수 없습니다.',
  },
  es: {
    browser: 'Explorador de servidores', readme: 'Documentación', language: 'Idioma', subscription: 'Suscripción de Mihomo',
    intro: 'Importa esta URL en Clash Verge Rev para recibir nuevos servidores y reglas de enrutamiento.', copyURL: 'Copiar URL',
    guide: 'Cómo usar la suscripción', install: 'Descarga e instala Clash Verge Rev.',
    importStep: 'Copia la URL de arriba. En Perfiles, pégala en el campo de suscripción y selecciona Importar.',
    activate: 'Activa el perfil, cambia al modo Regla y elige un servidor en Proxies → VPNGate-Test.',
    automaticGroups: 'En VPNGate-Test, elige VPNGate-Auto para priorizar la baja latencia o VPNGate-Fallback para usar el primer servidor disponible según el orden de la lista. Ambas opciones pueden cambiar el país de salida.',
    systemProxy: 'Activa el proxy del sistema si tu navegador usa esa configuración. El modo Global tiene su propio selector. Elige VPNGate-Test dentro de GLOBAL para usar la selección anterior.',
    diagram: 'Guía ilustrada para importar la suscripción', nodes: 'Servidores públicos', refresh: 'Actualizar lista',
    search: 'Buscar servidores', placeholder: 'Buscar por host, IP, país u operador', countryFilter: 'Filtrar por país o región',
    allCountries: 'Todos los países y regiones', sort: 'Ordenar servidores', highestScore: 'Mayor puntuación', lowestLatency: 'Menor latencia',
    fastest: 'Mayor velocidad', mostSessions: 'Más sesiones', longestUptime: 'Mayor tiempo activo', export: 'Exportar YAML de Mihomo',
    selectAll: 'Seleccionar los servidores del filtro', country: 'País / región', host: 'Host / IP', score: 'Puntuación', ping: 'Latencia',
    speed: 'Velocidad', sessions: 'Sesiones', config: 'Configuración', close: 'Cerrar', details: 'Detalles del servidor',
    source: 'Origen', ippureSource: 'IPPure', hostnameSource: 'hostname',
    ippureSourceHint: 'IPPure identificó una IP residencial con una puntuación de riesgo inferior a 40.',
    hostnameSourceHint: 'IPPure no estaba disponible. Clasificado por las reglas de nombre de host de HomeGuardian, sin confirmación de IPPure.',
    format: 'Formato de exportación', preview: 'Vista previa de la configuración', edit: 'Editar YAML de Mihomo',
    copyConfig: 'Copiar configuración', download: 'Descargar {ext}', view: 'Ver', selectServer: 'Seleccionar {ip}', viewServer: 'Ver configuración de {ip}',
    unknown: 'Desconocido', loading: 'Cargando servidores…', noMatch: 'No hay coincidencias. Prueba con otra búsqueda o filtro.',
    none: 'No hay servidores disponibles.', updated: 'Actualizado el {time}', loadError: 'No se pudo cargar la lista de servidores.',
    retry: 'Selecciona Actualizar lista para volver a intentarlo.', network: 'Comprueba la conexión o inténtalo más tarde.',
    invalidData: 'El servidor devolvió una lista no válida.', transport: 'Transporte', uptime: 'Tiempo activo', users: 'Usuarios totales',
    traffic: 'Tráfico total', logs: 'Conservación de registros', operator: 'Operador', notes: 'Notas', bulkStats: 'Seleccionados {selected} · Exportables {count}',
    copiedConfig: 'Configuración copiada', copiedURL: 'URL de suscripción copiada', manual: 'Texto seleccionado. Cópialo manualmente.',
    decodeError: 'No se pudo decodificar el perfil OpenVPN.', skipped: 'No se pudo convertir este perfil a Mihomo.',
  },
  hi: {
    browser: 'सर्वर ब्राउज़र', readme: 'दस्तावेज़', language: 'भाषा', subscription: 'Mihomo सदस्यता',
    intro: 'सर्वर और रूटिंग नियमों के अपडेट पाने के लिए यह URL Clash Verge Rev में इंपोर्ट करें।', copyURL: 'URL कॉपी करें',
    guide: 'सदस्यता कैसे इस्तेमाल करें', install: 'Clash Verge Rev डाउनलोड करके इंस्टॉल करें।',
    importStep: 'ऊपर दिया URL कॉपी करें। Profiles में सदस्यता URL के फ़ील्ड में इसे पेस्ट करें और Import चुनें।',
    activate: 'प्रोफ़ाइल सक्रिय करें, Rule मोड चुनें और Proxies → VPNGate-Test में एक सर्वर चुनें।',
    automaticGroups: 'VPNGate-Test में कम विलंब वाले सर्वर को प्राथमिकता देने के लिए VPNGate-Auto चुनें। सूची के क्रम में पहला उपलब्ध सर्वर इस्तेमाल करने के लिए VPNGate-Fallback चुनें। अपने आप सर्वर बदलने पर आपका निकास देश भी बदल सकता है।',
    systemProxy: 'अगर आपका ब्राउज़र सिस्टम की प्रॉक्सी सेटिंग इस्तेमाल करता है, तो System Proxy चालू करें। Global मोड की सेटिंग अलग होती है। ऊपर चुने गए सर्वर या समूह को इस्तेमाल करने के लिए GLOBAL में VPNGate-Test चुनें।',
    diagram: 'सदस्यता इंपोर्ट करने की सचित्र मार्गदर्शिका', nodes: 'सार्वजनिक सर्वर', refresh: 'सूची रीफ़्रेश करें',
    search: 'सर्वर खोजें', placeholder: 'होस्ट, IP, देश या संचालक से खोजें', countryFilter: 'देश या क्षेत्र से फ़िल्टर करें',
    allCountries: 'सभी देश और क्षेत्र', sort: 'सर्वर क्रम', highestScore: 'सबसे अधिक स्कोर पहले', lowestLatency: 'सबसे कम विलंब पहले',
    fastest: 'सबसे तेज़ पहले', mostSessions: 'सबसे अधिक सत्र पहले', longestUptime: 'सबसे लंबा अपटाइम पहले', export: 'Mihomo YAML एक्सपोर्ट करें',
    selectAll: 'फ़िल्टर से मिले सभी सर्वर चुनें', country: 'देश / क्षेत्र', host: 'होस्ट / IP', score: 'स्कोर', ping: 'विलंब', speed: 'गति',
    sessions: 'सत्र', config: 'कॉन्फ़िगरेशन', close: 'बंद करें', details: 'सर्वर का विवरण', format: 'एक्सपोर्ट फ़ॉर्मैट',
    source: 'स्रोत', ippureSource: 'IPPure', hostnameSource: 'hostname',
    ippureSourceHint: 'IPPure ने इसे आवासीय IP माना है और जोखिम स्कोर 40 से कम है।',
    hostnameSourceHint: 'IPPure उपलब्ध नहीं था। HomeGuardian के होस्टनाम नियमों से अनुमान लगाया गया है; IPPure से पुष्टि नहीं हुई है।',
    preview: 'कॉन्फ़िगरेशन का पूर्वावलोकन', edit: 'Mihomo YAML संपादित करें', copyConfig: 'कॉन्फ़िगरेशन कॉपी करें', download: '{ext} डाउनलोड करें',
    view: 'देखें', selectServer: '{ip} चुनें', viewServer: '{ip} का कॉन्फ़िगरेशन देखें', unknown: 'अज्ञात', loading: 'सर्वर लोड हो रहे हैं…',
    noMatch: 'कोई सर्वर नहीं मिला। खोज या फ़िल्टर बदलें।', none: 'कोई सर्वर उपलब्ध नहीं है।', updated: 'अपडेट का समय {time}',
    loadError: 'सर्वर सूची लोड नहीं हो सकी।', retry: 'दोबारा कोशिश करने के लिए सूची रीफ़्रेश करें।', network: 'कनेक्शन जाँचें या कुछ देर बाद फिर कोशिश करें।',
    invalidData: 'सर्वर से अमान्य सूची मिली।', transport: 'ट्रांसपोर्ट', uptime: 'अपटाइम', users: 'कुल उपयोगकर्ता', traffic: 'कुल ट्रैफ़िक',
    logs: 'लॉग रखने की अवधि', operator: 'संचालक', notes: 'टिप्पणी', bulkStats: 'चुने गए {selected} · एक्सपोर्ट योग्य {count}',
    copiedConfig: 'कॉन्फ़िगरेशन कॉपी हो गया', copiedURL: 'सदस्यता URL कॉपी हो गया', manual: 'टेक्स्ट चुन लिया गया है। इसे मैन्युअल रूप से कॉपी करें।',
    decodeError: 'OpenVPN प्रोफ़ाइल डिकोड नहीं हो सकी।', skipped: 'इस प्रोफ़ाइल को Mihomo में नहीं बदला जा सका।',
  },
  ar: {
    browser: 'متصفح الخوادم', readme: 'دليل المشروع', language: 'اللغة', subscription: 'اشتراك Mihomo',
    intro: 'استورد هذا الرابط في Clash Verge Rev لتلقّي تحديثات الخوادم وقواعد التوجيه.', copyURL: 'نسخ الرابط',
    guide: 'كيفية استخدام الاشتراك', install: 'نزّل Clash Verge Rev وثبّته.',
    importStep: 'انسخ الرابط أعلاه. افتح الملفات الشخصية (Profiles)، والصقه في حقل رابط الاشتراك، ثم اختر استيراد (Import).',
    activate: 'فعّل الملف واختر وضع القواعد (Rule). من قسم الوكلاء (Proxies)، اختر خادمًا ضمن VPNGate-Test.',
    automaticGroups: 'داخل VPNGate-Test، اختر VPNGate-Auto لإعطاء الأولوية للخوادم الأقل تأخيرًا، أو VPNGate-Fallback لاستخدام أول خادم متاح حسب ترتيب القائمة. قد يتغير بلد الخروج عند تبديل الخادم تلقائيًا.',
    systemProxy: 'فعّل وكيل النظام (System Proxy) إذا كان متصفحك يتبع إعدادات وكيل النظام. للوضع العام إعداد مستقل، لذا اختر VPNGate-Test داخل GLOBAL لاستخدام اختيارك السابق.',
    diagram: 'دليل مصوّر لاستيراد الاشتراك', nodes: 'الخوادم العامة', refresh: 'تحديث القائمة',
    search: 'البحث عن خوادم', placeholder: 'ابحث بالمضيف أو عنوان IP أو البلد أو المشغّل', countryFilter: 'التصفية حسب البلد أو المنطقة',
    allCountries: 'جميع البلدان والمناطق', sort: 'ترتيب الخوادم', highestScore: 'الأعلى تقييمًا أولًا', lowestLatency: 'الأقل تأخيرًا أولًا',
    fastest: 'الأسرع أولًا', mostSessions: 'الأكثر جلسات أولًا', longestUptime: 'الأطول تشغيلًا أولًا', export: 'تصدير ملف Mihomo YAML',
    selectAll: 'تحديد كل الخوادم المطابقة', country: 'البلد / المنطقة', host: 'المضيف / IP', score: 'التقييم', ping: 'زمن الاستجابة',
    speed: 'السرعة', sessions: 'الجلسات', config: 'الإعدادات', close: 'إغلاق', details: 'تفاصيل الخادم', format: 'صيغة التصدير',
    source: 'المصدر', ippureSource: 'IPPure', hostnameSource: 'hostname',
    ippureSourceHint: 'صنّف IPPure العنوان على أنه سكني بدرجة مخاطر أقل من 40.',
    hostnameSourceHint: 'تعذّر استخدام IPPure. التصنيف تقديري حسب قواعد اسم المضيف في HomeGuardian، ولم يؤكده IPPure.',
    preview: 'معاينة الإعدادات', edit: 'تعديل ملف Mihomo YAML', copyConfig: 'نسخ الإعدادات', download: 'تنزيل {ext}',
    view: 'عرض', selectServer: 'تحديد {ip}', viewServer: 'عرض إعدادات {ip}', unknown: 'غير معروف', loading: 'جارٍ تحميل الخوادم…',
    noMatch: 'لا توجد خوادم مطابقة. غيّر البحث أو عوامل التصفية.', none: 'لا توجد خوادم متاحة.', updated: 'آخر تحديث {time}',
    loadError: 'تعذّر تحميل قائمة الخوادم.', retry: 'اختر تحديث القائمة للمحاولة مجددًا.', network: 'تحقّق من الاتصال أو حاول لاحقًا.',
    invalidData: 'أعاد الخادم قائمة غير صالحة.', transport: 'بروتوكول النقل', uptime: 'مدة التشغيل', users: 'إجمالي المستخدمين',
    traffic: 'إجمالي البيانات', logs: 'مدة الاحتفاظ بالسجلات', operator: 'المشغّل', notes: 'ملاحظات', bulkStats: 'المحدد {selected} · القابل للتصدير {count}',
    copiedConfig: 'نُسخت الإعدادات', copiedURL: 'نُسخ رابط الاشتراك', manual: 'تم تحديد النص. يُرجى نسخه يدويًا.',
    decodeError: 'تعذّرت قراءة ملف OpenVPN.', skipped: 'تعذّر تحويل هذا الملف إلى صيغة Mihomo.',
  },
};

export function isLocale(value) {
  return Object.hasOwn(messages, value);
}

export function resolveLocale(query, saved) {
  return isLocale(query) ? query : isLocale(saved) ? saved : 'zh-CN';
}

export function sourceLabel(source) {
  if (source === 'ippure' || source === 'ippure-openvpn-egress') return 'ippure';
  if (source === 'homeguardian-hostname-fallback') return 'hostname';
  return 'unknown';
}

export function subscriptionURL(currentURL) {
  const page = new URL(currentURL);
  const target = new URL('./subscription.yaml', page);
  const uuid = page.searchParams.get('uuid');
  if (uuid) target.searchParams.set('uuid', uuid);
  return target.href;
}

export function translate(locale, key, values = {}) {
  return messages[locale][key].replace(/\{(\w+)\}/g, (_, name) => values[name]);
}

// These are the diagnostics returned by the shared converter, including stored snapshots.
const diagnostics = [
  ['OpenVPN profile is empty or exceeds the size limit', 'OpenVPN 配置为空或超出大小限制。', 'El perfil OpenVPN está vacío o es demasiado grande.', 'OpenVPN प्रोफ़ाइल खाली है या सीमा से बड़ी है।', 'ملف OpenVPN فارغ أو يتجاوز الحجم المسموح.', 'OpenVPN プロファイルが空か、サイズの上限を超えています。', 'OpenVPN 프로필이 비어 있거나 크기 제한을 초과했습니다.'],
  ['Could not decode the OpenVPN profile', '无法解码 OpenVPN 配置。', 'No se pudo decodificar el perfil OpenVPN.', 'OpenVPN प्रोफ़ाइल डिकोड नहीं हो सकी।', 'تعذّرت قراءة ملف OpenVPN.', 'OpenVPN プロファイルをデコードできませんでした。', 'OpenVPN 프로필을 디코딩할 수 없습니다.'],
  ['Incomplete or duplicate certificate or key block', '证书或密钥块不完整或重复', 'Bloque de certificado o clave incompleto o duplicado', 'प्रमाणपत्र या कुंजी का ब्लॉक अधूरा है या दोहराया गया है', 'كتلة الشهادة أو المفتاح ناقصة أو مكررة', '証明書または鍵のブロックが不完全か重複しています', '인증서 또는 키 블록이 불완전하거나 중복되었습니다'],
  ['Unsupported directive', '不支持的指令', 'Directiva no compatible', 'असमर्थित निर्देश', 'تعليمة غير مدعومة', '未対応のディレクティブ', '지원하지 않는 지시문'],
  ['Duplicate directive or missing argument', '指令重复或缺少参数', 'Directiva duplicada o argumento ausente', 'निर्देश दोहराया गया है या तर्क मौजूद नहीं है', 'تعليمة مكررة أو وسيط مفقود', 'ディレクティブが重複しているか、引数が不足しています', '지시문이 중복되었거나 인수가 누락되었습니다'],
  ['Invalid server IPv4 address', '节点 IPv4 地址无效。', 'Dirección IPv4 del servidor no válida.', 'सर्वर का IPv4 पता अमान्य है।', 'عنوان IPv4 للخادم غير صالح.', 'サーバーの IPv4 アドレスが正しくありません。', '서버 IPv4 주소가 올바르지 않습니다.'],
  ['Only dev tun is supported', '仅支持 dev tun。', 'Solo se admite dev tun.', 'केवल dev tun समर्थित है।', 'يُدعم dev tun فقط.', 'dev tun のみ対応しています。', 'dev tun만 지원합니다.'],
  ['remote must specify the listed server IP and a port', 'remote 需要指定列表中的节点 IP 和端口。', 'remote debe indicar la IP del servidor listado y un puerto.', 'remote में सूची वाला सर्वर IP और पोर्ट होना चाहिए।', 'يجب أن يحتوي remote على عنوان الخادم المدرج ومنفذ.', 'remote には一覧にあるサーバーの IP アドレスとポートを指定してください。', 'remote에는 목록에 있는 서버의 IP 주소와 포트를 지정해야 합니다.'],
  ['remote port is out of range', 'remote 端口超出范围。', 'Puerto de remote fuera de rango.', 'remote का पोर्ट सीमा से बाहर है।', 'منفذ remote خارج النطاق.', 'remote のポートが有効範囲外です。', 'remote 포트가 허용 범위를 벗어났습니다.'],
  ['Unsupported transport protocol', '传输协议不受支持。', 'Protocolo de transporte no compatible.', 'ट्रांसपोर्ट प्रोटोकॉल समर्थित नहीं है।', 'بروتوكول النقل غير مدعوم.', 'この通信プロトコルには対応していません。', '지원하지 않는 전송 프로토콜입니다.'],
  ['Unsupported cipher or cipher negotiation list', '加密算法或协商列表不受支持。', 'Cifrado o lista de negociación no compatibles.', 'सिफ़र या उसकी वार्ता सूची समर्थित नहीं है।', 'خوارزمية التشفير أو قائمة التفاوض غير مدعومة.', '暗号方式または暗号ネゴシエーションのリストに対応していません。', '암호화 알고리즘 또는 암호 협상 목록을 지원하지 않습니다.'],
  ['Unsupported auth algorithm', 'auth 算法不受支持。', 'Algoritmo auth no compatible.', 'auth एल्गोरिदम समर्थित नहीं है।', 'خوارزمية auth غير مدعومة.', 'この認証アルゴリズムには対応していません。', '지원하지 않는 인증 알고리즘입니다.'],
  ['An inline PEM CA, client certificate and private key are required', '配置需要内嵌 PEM 格式的 CA、客户端证书和私钥。', 'Se requieren una CA, un certificado de cliente y una clave privada en bloques PEM integrados.', 'प्रोफ़ाइल में PEM प्रारूप का CA, क्लाइंट प्रमाणपत्र और निजी कुंजी होनी चाहिए।', 'يلزم تضمين شهادة الجهة المصدرة وشهادة العميل ومفتاحه الخاص بتنسيق PEM.', 'PEM 形式の CA 証明書、クライアント証明書、秘密鍵をプロファイルに埋め込んでください。', '프로필에 PEM 형식의 CA 인증서, 클라이언트 인증서 및 개인 키가 포함되어야 합니다.'],
  ['CA, client certificate or private key validation failed', 'CA、客户端证书或私钥校验失败。', 'Falló la validación de la CA, el certificado del cliente o la clave privada.', 'CA, क्लाइंट प्रमाणपत्र या निजी कुंजी का सत्यापन विफल रहा।', 'تعذّر التحقق من شهادة الجهة المصدرة أو شهادة العميل أو مفتاحه الخاص.', 'CA 証明書、クライアント証明書、または秘密鍵を検証できませんでした。', 'CA 인증서, 클라이언트 인증서 또는 개인 키의 유효성을 확인하지 못했습니다.'],
  ['Duplicate server name. Kept the first entry.', '已保留第一个同名节点。', 'Nombre duplicado. Se conservó la primera entrada.', 'सर्वर का नाम दोहराया गया है। पहली प्रविष्टि रखी गई।', 'اسم الخادم مكرر. تم الاحتفاظ بالإدخال الأول.', 'サーバー名が重複しているため、最初の項目を使用します。', '서버 이름이 중복되어 첫 번째 항목만 유지했습니다.'],
];

export function localizeWarning(locale, warning) {
  const separator = ' · ';
  const index = warning.indexOf(separator);
  const label = index < 0 ? '' : warning.slice(0, index);
  const reason = index < 0 ? warning : warning.slice(index + separator.length);
  const entry = diagnostics.find(([english]) => reason === english || reason.startsWith(english + ': '));
  let description = translate(locale, 'skipped');
  if (entry) {
    const column = ['en', 'zh-CN', 'es', 'hi', 'ar', 'ja', 'ko'].indexOf(locale);
    description = entry[column] + reason.slice(entry[0].length);
  }
  return (label && label !== 'Unknown server' ? label + separator : '') + description;
}
