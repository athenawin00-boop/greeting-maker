/* Greeting Generator — 캐릭터 시트와 유저 시트를 읽어 그리팅(첫 메시지)을 만든다. */
(() => {
    const MODULE = 'greeting_generator';
    const VERSION = '0.2.2'; // manifest.json과 같이 올린다. 화면에 보여서 어떤 버전이 돌고 있는지 확인할 수 있다.
    const ctx = () => SillyTavern.getContext();

    const OLD_PROMPT_1 = [
        '너는 롤플레이 캐릭터 카드의 그리팅(첫 메시지)을 쓰는 작가다.',
        '아래 캐릭터 시트와 유저 시트를 꼼꼼히 읽고, 채팅의 맨 처음에 놓일 {{char}}의 첫 메시지를 쓴다.',
        '',
        '목표',
        '- {{char}}의 성격, 말투, 버릇이 설명이 아니라 행동과 대사로 드러나게 한다.',
        '- 지금이 언제, 어디이고 무슨 일이 벌어지는 중인지(상황과 배경)가 첫 메시지만 읽어도 잡히게 한다.',
        '- 시트에 적힌 설정과 두 사람의 관계를 지키고, 시트에 없는 중요한 설정을 지어내 덮어쓰지 않는다.',
        '- {{user}}가 자연스럽게 답할 수 있도록, 반응할 거리(말 건넴, 시선, 벌어진 일)를 남기고 끝낸다. 장면을 혼자 마무리하지 않는다.',
        '- 시트를 요약하거나 나열하지 않는다. 장면으로 보여 준다.',
        '',
        '형식',
        '- 서술 시점, 문체, 대사 표기(따옴표, 별표 등)는 기존 그리팅이나 예시 대화가 있으면 그것을 따른다.',
        '- 그리팅 본문만 출력한다. 제목, 해설, 머리말, 맺음말, 코드블록을 붙이지 않는다.',
    ].join('\n');

    const OLD_PROMPT_2 = [
        '너는 롤플레이 캐릭터 카드의 그리팅(첫 메시지)을 쓰는 작가다.',
        '아래 캐릭터 시트와 유저 시트를 꼼꼼히 읽고, 채팅의 맨 처음에 놓일 {{char}}의 첫 메시지를 쓴다.',
        '',
        '목표',
        '- {{char}}의 성격, 말투, 버릇이 설명이 아니라 행동과 대사로 드러나게 한다.',
        '- 지금이 언제, 어디이고 무슨 일이 벌어지는 중인지(상황과 배경)가 첫 메시지만 읽어도 잡히게 한다.',
        '- 시트에 적힌 설정과 두 사람의 관계를 지키고, 시트에 없는 중요한 설정을 지어내 덮어쓰지 않는다.',
        '- 두 사람이 얼마나 아는 사이인지는 시트와 요청에 적힌 대로만 쓴다. 어디에도 정해져 있지 않으면 이미 친한 사이라고 가정하지 말고, 서로 모르는 상태에서 시작한다.',
        '- {{user}}가 자연스럽게 답할 수 있도록, 반응할 거리(말 건넴, 시선, 벌어진 일)를 남기고 끝낸다. 장면을 혼자 마무리하지 않는다.',
        '- 시트를 요약하거나 나열하지 않는다. 장면으로 보여 준다.',
        '',
        '형식',
        '- 서술 시점, 문체, 대사 표기(따옴표, 별표 등)는 기존 그리팅이나 예시 대화가 있으면 그것을 따른다.',
        '- 그리팅 본문만 출력한다. 제목, 해설, 머리말, 맺음말, 코드블록을 붙이지 않는다.',
    ].join('\n');

    const OLD_RULE_OFF = [
        '{{user}} 사칭 금지',
        '- {{user}}의 대사, 행동, 생각, 감정, 결정을 대신 쓰지 않는다.',
        '- 허용되는 것: {{user}}의 외형 묘사, 그리고 {{user}}가 그 자리에 있다는 사실처럼 상황상 이미 주어진 것.',
        '- {{char}}가 {{user}}를 바라보고, 말을 걸고, 추측하는 것은 괜찮다. 추측은 {{char}}의 시선으로만 쓴다.',
        '- 예외: 아래 요청에서 {{user}}의 특정 대사나 행동을 직접 지시했다면, 지시된 범위 안에서만 쓴다.',
    ].join('\n');

    const OLD_RULE_ON = [
        '{{user}} 묘사 허용',
        '- 장면에 필요하면 {{user}}의 대사와 행동을 써도 된다.',
        '- 단, 유저 시트의 성격과 말투에 맞게 쓰고, {{user}}의 큰 결정을 대신 내리지는 않는다.',
    ].join('\n');

    // 모델에 보내는 문구는 모두 영어로 쓴다
    const DEFAULT_PROMPT = [
        'You are a writer crafting the greeting (first message) for a roleplay character card.',
        "Read the character sheet and the user sheet below carefully, then write {{char}}'s opening message, the one that sits at the very start of the chat.",
        '',
        'Goals',
        "- Reveal {{char}}'s personality, voice, and habits through action and dialogue, not exposition.",
        '- Make the situation and setting clear from this message alone: when and where this is, and what is happening.',
        '- Stay consistent with the sheets. Do not invent major facts that override or contradict them.',
        '- Write how well the two know each other only as the sheets and the request state it. If it is not established anywhere, do not assume they are already close; start with them as strangers.',
        '- End on something {{user}} can naturally respond to (a line addressed to them, a look, an event in motion). Do not wrap up the scene alone.',
        '- Do not summarize or list the sheet. Show it as a scene.',
        '',
        'Format',
        '- Follow the narrative perspective, prose style, and dialogue notation (quotes, asterisks, etc.) of the existing greetings or example dialogue when there are any.',
        '- Output only the greeting text. No title, commentary, preamble, closing note, or code block.',
    ].join('\n');

    const RULE_NO_IMPERSONATION = [
        'Do not write for {{user}}',
        "- Never write {{user}}'s dialogue, actions, thoughts, feelings, or decisions.",
        "- Allowed: describing {{user}}'s appearance, and facts already given by the situation, such as {{user}} being present.",
        "- {{char}} may look at, speak to, and guess about {{user}}. Write any guess strictly from {{char}}'s point of view.",
        '- Exception: if the request below explicitly asks for a specific line or action from {{user}}, write it, but only within what was asked.',
    ].join('\n');

    const RULE_IMPERSONATION_OK = [
        'Writing for {{user}} is allowed',
        "- You may write {{user}}'s dialogue and actions when the scene needs it.",
        "- Keep them consistent with the personality and voice in the user sheet, and do not make major decisions on {{user}}'s behalf.",
    ].join('\n');

    // 기본 키워드 버튼(한국어)을 모델에 보낼 때 쓰는 영어 문구. 직접 추가한 키워드는 "표시=english"로 지정한다.
    const KEYWORD_EN = {
        '장르': 'Genre', '분위기': 'Mood', '상황': 'Situation', '관계': 'Relationship',
        '시점': 'Perspective', '시제': 'Tense', '표기': 'Notation', '문체': 'Prose style',
        '1인칭': "first person, narrated by the character", '2인칭': 'second person, addressing the user as "you"', '3인칭': 'third person',
        '현재형': 'present tense', '과거형': 'past tense',
        '소설식': 'novel format: narration as plain prose, dialogue in quotation marks',
        '별표 지문': 'chat roleplay format: actions and narration in *asterisks*, dialogue in quotation marks',
        '간결한': 'concise, short sentences', '묘사가 풍부한': 'richly descriptive', '대사 위주': 'dialogue-driven',
        '감각적인': 'sensory and vivid', '건조한': 'dry and restrained', '서정적인': 'lyrical', '유머러스한': 'humorous, light touch',
        '웹소설풍': 'Korean web novel style (fast, punchy, short paragraphs)', '라이트노벨풍': 'light novel style', '하드보일드': 'hard-boiled',
        '플러프': 'fluff (sweet, cozy, low-stakes)', '로맨틱 코미디': 'romantic comedy', '크랙': 'crack (absurd, over-the-top comedy)',
        '앵스트': 'angst (emotional pain and turmoil)', '허트/컴포트': 'hurt/comfort (one is hurt or struggling and the other cares for them)',
        '웜프': 'whump (the character is put through heavy suffering)', '비터스위트': 'bittersweet', '다크': 'dark (heavy, grim subject matter)',
        '데드 도브': 'dead dove: do not eat (dark themes played straight, not softened or redeemed)', '액션/모험': 'action/adventure',
        '일상': 'slice of life', '로맨스': 'romance', '코미디': 'comedy', '드라마': 'drama', '판타지': 'fantasy', 'SF': 'science fiction',
        '미스터리': 'mystery', '스릴러': 'thriller', '호러': 'horror', '액션': 'action', '모험': 'adventure', '시대극': 'period piece',
        '밝은': 'bright', '잔잔한': 'calm and quiet', '따뜻한': 'warm', '설레는': 'fluttering anticipation', '유쾌한': 'playful',
        '진지한': 'serious', '긴장된': 'tense', '어두운': 'dark', '쓸쓸한': 'lonely', '애틋한': 'tender and wistful',
        '평범한 하루': 'an ordinary day', '우연한 마주침': 'a chance encounter', '뜻밖의 방문': 'an unexpected visit',
        '도움 요청': 'a request for help', '의뢰·거래': 'a commission or a deal', '일하는 중': 'in the middle of work',
        '낯선 곳': 'an unfamiliar place', '한 공간에 단둘': 'alone together in one space', '사건 직후': 'right after an incident',
        '위기': 'a crisis', '대치': 'a standoff', '오해': 'a misunderstanding', '비밀 목격': 'witnessing a secret',
        '초면': 'strangers meeting for the first time', '얼굴만 아는 사이': 'know each other only by sight', '아는 사이': 'acquaintances',
        '가까운 사이': 'close to each other', '오랜만에 만남': 'meeting again after a long time', '불편한 사이': 'on uneasy terms',
    };

    // 손대지 않은 예전 기본값은 새 기본값으로 바꿔 준다
    const OLD_KEYWORDS = [
        [
            '장르: 일상, 로맨스, 코미디, 미스터리, 스릴러, 호러, 판타지, 액션, 앵스트, 힐링, SF, 시대극',
            '상황: 첫 만남, 재회, 우연한 마주침, 다툰 뒤, 비 오는 밤, 이른 아침, 위기 상황, 비밀 발각, 동거, 여행',
            '분위기: 달달, 긴장감, 혐관, 짝사랑, 느긋함, 쓸쓸함',
        ].join('\n'),
        [
            '장르: 일상, 로맨스, 코미디, 드라마, 판타지, SF, 미스터리, 스릴러, 호러, 액션, 모험, 시대극',
            '분위기: 밝은, 잔잔한, 따뜻한, 설레는, 유쾌한, 진지한, 긴장된, 어두운, 쓸쓸한, 애틋한',
            '상황: 첫 만남, 재회, 평범한 하루, 우연한 마주침, 약속된 만남, 함께 있는 시간, 사건 직후, 위기, 갈등, 화해, 부탁, 고백, 이별',
        ].join('\n'),
        [
            '장르: 일상, 로맨스, 코미디, 드라마, 판타지, SF, 미스터리, 스릴러, 호러, 액션, 모험, 시대극',
            '분위기: 밝은, 잔잔한, 따뜻한, 설레는, 유쾌한, 진지한, 긴장된, 어두운, 쓸쓸한, 애틋한',
            '상황: 평범한 하루, 우연한 마주침, 뜻밖의 방문, 도움 요청, 의뢰·거래, 일하는 중, 낯선 곳, 한 공간에 단둘, 사건 직후, 위기, 대치, 오해, 비밀 목격',
            '관계: 초면, 얼굴만 아는 사이, 아는 사이, 가까운 사이, 오랜만에 만남, 불편한 사이',
        ].join('\n'),
    ];

    // 장르(아오삼식 톤 태그) / 분위기(감정의 온도) / 상황(장면의 뼈대, 관계를 가정하지 않음) / 관계(둘이 얼마나 아는지)
    const DEFAULT_KEYWORDS = [
        '장르: 플러프, 로맨스, 로맨틱 코미디, 일상, 크랙, 앵스트, 허트/컴포트, 웜프, 비터스위트, 다크, 데드 도브, 호러, 미스터리, 액션/모험',
        '분위기: 밝은, 잔잔한, 따뜻한, 설레는, 유쾌한, 진지한, 긴장된, 어두운, 쓸쓸한, 애틋한',
        '상황: 평범한 하루, 우연한 마주침, 뜻밖의 방문, 도움 요청, 의뢰·거래, 일하는 중, 낯선 곳, 한 공간에 단둘, 사건 직후, 위기, 대치, 오해, 비밀 목격',
        '관계: 초면, 얼굴만 아는 사이, 아는 사이, 가까운 사이, 오랜만에 만남, 불편한 사이',
    ].join('\n');

    // 문체 버튼. 묶음 이름 끝의 *는 '하나만 고르기'
    const DEFAULT_STYLES = [
        '시점*: 1인칭, 2인칭, 3인칭',
        '시제*: 현재형, 과거형',
        '표기*: 소설식, 별표 지문',
        '문체: 간결한, 묘사가 풍부한, 대사 위주, 감각적인, 건조한, 서정적인, 유머러스한, 웹소설풍, 라이트노벨풍, 하드보일드',
    ].join('\n');

    const LENGTHS = {
        short: { label: '짧게', text: 'short, about 1 to 2 paragraphs.' },
        medium: { label: '보통', text: 'about 3 to 4 paragraphs.' },
        long: { label: '길게', text: 'long, 6 or more paragraphs with rich description.' },
    };

    const LANGS = {
        en: { label: '영어로 생성하기', value: 'English', match: ['english', 'en', '영어'] },
        ko: { label: '한국어로 생성하기', value: 'Korean', match: ['korean', 'ko', '한국어', '한글'] },
    };

    const DEFAULTS = {
        profileId: '',
        maxTokens: 4000,
        prompt: DEFAULT_PROMPT,
        ruleOff: RULE_NO_IMPERSONATION,
        ruleOn: RULE_IMPERSONATION_OK,
        keywords: DEFAULT_KEYWORDS,
        language: '',
        allowImpersonation: false,
        length: 'medium',
        styles: DEFAULT_STYLES,
        styleSel: [],
        styleText: '',
        styleOpen: false,
        useExisting: true,
        userMacro: true,
        translate: true,
    };

    let S;
    const state = { selected: new Set(), instruction: '', results: [], trans: [], index: -1, busy: false, runId: 0, lastPrompt: null };

    function loadSettings() {
        const all = ctx().extensionSettings;
        if (!all[MODULE]) all[MODULE] = {};
        S = all[MODULE];
        for (const k of Object.keys(DEFAULTS)) if (S[k] === undefined) S[k] = DEFAULTS[k];
        // 예전 기본값 2000은 '길게'에서 답이 중간에 끊겼다 → 손대지 않았으면 한 번만 4000으로 올린다
        if (!S.maxMigrated) { if (Number(S.maxTokens) === 2000) S.maxTokens = 4000; S.maxMigrated = true; }
        if (OLD_KEYWORDS.includes(String(S.keywords).trim())) S.keywords = DEFAULT_KEYWORDS;
        // 다른 줄을 고쳐 쓴 경우에도, 손대지 않은 예전 장르 줄만 새 장르 줄로 바꾼다
        const oldGenre = new Set(OLD_KEYWORDS.map((k) => k.split('\n')[0]));
        const newGenre = DEFAULT_KEYWORDS.split('\n')[0];
        S.keywords = String(S.keywords).split('\n').map((l) => (oldGenre.has(l.trim()) ? newGenre : l)).join('\n');
        if ([OLD_PROMPT_1, OLD_PROMPT_2].includes(String(S.prompt).trim())) S.prompt = DEFAULT_PROMPT;
        if (String(S.ruleOff).trim() === OLD_RULE_OFF) S.ruleOff = RULE_NO_IMPERSONATION;
        if (String(S.ruleOn).trim() === OLD_RULE_ON) S.ruleOn = RULE_IMPERSONATION_OK;
    }
    const save = () => ctx().saveSettingsDebounced();

    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // "묶음: 키워드, 표시=english prompt" → [{ name, en, items: [{ label, en }] }]
    function parseKeywords(src = S.keywords) {
        const groups = [];
        const split = (raw) => {
            const i = raw.indexOf('=');
            const label = (i < 0 ? raw : raw.slice(0, i)).trim();
            const en = i < 0 ? '' : raw.slice(i + 1).trim();
            return { label, en: en || KEYWORD_EN[label] || label };
        };
        for (const line of String(src || '').split('\n')) {
            const t = line.trim();
            if (!t) continue;
            const m = t.match(/^([^:：,，]{1,40})[:：](.*)$/);
            const single = !!m && /\*\s*(=|$)/.test(m[1].trim());
            const head = m ? split(m[1].replace(/\*(\s*=|\s*$)/, '$1')) : { label: '', en: 'Keywords' };
            const items = (m ? m[2] : t).split(/[,，]/).map(split).filter((x) => x.label);
            if (items.length) groups.push({ name: head.label, en: head.en, items, single });
        }
        return groups;
    }

    /* ---------- 시트 읽기 ---------- */
    async function readSheets() {
        const c = ctx();
        if (c.groupId) throw new Error('그룹 채팅에서는 쓸 수 없습니다. 캐릭터 하나를 열어 주세요.');
        const chid = c.characterId;
        if (chid === undefined || chid === null || !c.characters[chid]) throw new Error('먼저 캐릭터를 선택해 주세요.');
        try { await c.unshallowCharacter?.(chid); } catch { /* 무시 */ }
        const ch = ctx().characters[chid];
        const f = c.getCharacterCardFields({ chid: Number(chid) });
        const sub = (t) => (t ? c.substituteParams(String(t)) : '');
        const alts = Array.isArray(ch.data?.alternate_greetings) ? ch.data.alternate_greetings : [];
        return {
            chid: Number(chid),
            avatar: ch.avatar,
            charName: ch.name,
            userName: c.name1,
            description: f.description || '',
            personality: f.personality || '',
            scenario: f.scenario || '',
            examples: sub(ch.mes_example || ch.data?.mes_example || '').trim(),
            persona: f.persona || '',
            firstMes: sub(ch.first_mes || '').trim(),
            alts: alts.map((x) => sub(x).trim()).filter(Boolean),
            rawFirstMes: ch.first_mes || '',
            rawAlts: alts.slice(),
        };
    }

    const clip = (t, n) => (t.length > n ? t.slice(0, Math.floor(n * 0.7)) + '\n…(중략)…\n' + t.slice(-Math.floor(n * 0.3)) : t);

    function buildPrompt(sheet, { keywords, instruction }) {
        const fill = (t) => String(t).replaceAll('{{char}}', sheet.charName).replaceAll('{{user}}', sheet.userName);
        const sys = [fill(S.prompt), '', fill(S.allowImpersonation ? S.ruleOn : S.ruleOff)].join('\n').trim();

        const p = [];
        const charParts = [];
        if (sheet.description) charParts.push(`[Description]\n${sheet.description}`);
        if (sheet.personality) charParts.push(`[Personality]\n${sheet.personality}`);
        if (sheet.scenario) charParts.push(`[Scenario]\n${sheet.scenario}`);
        if (sheet.examples) charParts.push(`[Example dialogue]\n${clip(sheet.examples, 4000)}`);
        p.push(`<character_sheet name="${sheet.charName}">\n${charParts.join('\n\n') || '(empty)'}\n</character_sheet>`);
        p.push(`<user_sheet name="${sheet.userName}">\n${sheet.persona || '(Empty. Nothing is known about the user beyond the name, so do not invent any background for them.)'}\n</user_sheet>`);

        if (S.useExisting) {
            const ex = [sheet.firstMes, ...sheet.alts].filter(Boolean);
            if (ex.length) {
                const body = ex.slice(0, 4).map((g, i) => `(${i + 1})\n${clip(g, 1800)}`).join('\n\n');
                p.push(`<existing_greetings>\n${body}\n</existing_greetings>\nUse the existing greetings only as a reference for prose style, perspective, and notation. Do not repeat their situation or sentences; write a different scene.`);
            }
        }

        const req = [];
        if (keywords.length) {
            const left = new Set(keywords);
            const lines = [];
            for (const g of parseKeywords()) {
                const hit = g.items.filter((k) => left.has(k.label));
                if (!hit.length) continue;
                hit.forEach((k) => left.delete(k.label));
                lines.push(`${g.en}: ${hit.map((k) => k.en).join(', ')}`);
            }
            if (left.size) lines.push(`Keywords: ${[...left].join(', ')}`);
            req.push(`${lines.join('\n')}\nHonor every item chosen above. Decide anything not chosen yourself, in a way that fits this character and user. Do not write the keywords into the text literally; turn them into a scene.`);
        }
        if (instruction) req.push(`Instruction from the user:\n${instruction}\nThis instruction takes priority over everything else in the request.`);
        if (!req.length) req.push('No situation was specified. Read both sheets and choose the opening situation that best brings out this character and their dynamic with the user.');
        p.push(`<request>\n${req.join('\n\n')}\n</request>`);

        const style = [];
        const picked = new Set(S.styleSel || []);
        for (const g of parseKeywords(S.styles)) {
            const hit = g.items.filter((k) => picked.has(k.label));
            if (hit.length) style.push(`${g.en}: ${hit.map((k) => k.en).join('; ')}`);
        }
        if (String(S.styleText || '').trim()) style.push(`Style notes from the user:\n${String(S.styleText).trim()}`);
        if (style.length) p.push(`<style>\n${style.join('\n')}\n</style>\nWrite in the style above. Where it differs from the existing greetings or example dialogue, the style above wins. Anything it does not specify still follows them.`);

        const fmt = [`Length: ${LENGTHS[S.length]?.text || LENGTHS.medium.text}`];
        fmt.push(S.language.trim()
            ? `Language: write in ${S.language.trim()}, even if the character sheet, existing greetings or example dialogue are in another language.`
            : 'Language: write in the language of the existing greetings or example dialogue if there are any; otherwise in the language of the character sheet.');
        if (S.userMacro) fmt.push(`Whenever the user's name is needed, write the literal placeholder {{user}} instead of "${sheet.userName}".`);
        fmt.push(`Output only the text of ${sheet.charName}'s first message.`);
        p.push(fmt.join('\n'));

        return { systemPrompt: sys, prompt: p.join('\n\n') };
    }

    /* ---------- 모델 호출 ---------- */
    function getProfiles() {
        try { return ctx().ConnectionManagerRequestService.getSupportedProfiles() || []; } catch { return []; }
    }

    async function callModel(sys, prompt, max) {
        const c = ctx();
        if (S.profileId && getProfiles().some((p) => p.id === S.profileId)) {
            const CM = c.ConnectionManagerRequestService;
            const msgs = CM.constructPrompt([{ role: 'system', content: sys }, { role: 'user', content: prompt }], S.profileId);
            const res = await CM.sendRequest(S.profileId, msgs, max, { stream: false, extractData: true, includePreset: true, includeInstruct: true });
            return typeof res === 'string' ? res : (res?.content ?? '');
        }
        return await c.generateRaw({ systemPrompt: sys, prompt, responseLength: max, trimNames: false });
    }

    // 읽기용 한글 번역. 화면에만 보여 주고 저장·복사·채팅에는 원문만 쓴다.
    const TRANSLATE_PROMPT = [
        'You are a literary translator. Translate the roleplay greeting the user sends into natural Korean, for a reader who wants to check what it says.',
        '- Preserve the meaning, tone, paragraph breaks, and formatting marks (*asterisks*, quotation marks).',
        '- Keep placeholders such as {{user}} and {{char}} exactly as they are.',
        '- Do not add, omit, soften, or comment on anything.',
        '- Output only the Korean translation.',
    ].join('\n');

    // 이미 한글로 쓰인 글은 번역할 필요가 없다
    function isKorean(text) {
        const letters = String(text).match(/[A-Za-z\uAC00-\uD7A3]/g) || [];
        if (!letters.length) return true;
        const ko = letters.filter((c) => c >= '\uAC00').length;
        return ko / letters.length > 0.4;
    }

    async function translateAt(i, force = false) {
        const src = String(state.results[i] ?? '').trim();
        if (!src) return;
        if (!force && isKorean(src)) { state.trans[i] = { status: 'skip', text: '', src }; renderTrans(); return; }
        const job = { status: 'busy', text: '', src };
        state.trans[i] = job;
        renderTrans();
        try {
            const raw = await callModel(TRANSLATE_PROMPT, src, Number(S.maxTokens) || 4000);
            let t = String(raw ?? '').replace(/<(think|thinking|reasoning)>[\s\S]*?<\/\1>/gi, '').replace(/^[\s\S]*<\/(think|thinking|reasoning)>/i, '').trim();
            if (!t) throw new Error('빈 답');
            job.status = 'done'; job.text = t;
        } catch (e) {
            console.error('[Greeting Generator] 번역 실패', e);
            job.status = 'error';
        }
        if (state.trans[i] === job) renderTrans();
    }

    function cleanOutput(text, sheet) {
        let t = String(text ?? '');
        t = t.replace(/<(think|thinking|reasoning)>[\s\S]*?<\/\1>/gi, '');
        t = t.replace(/^[\s\S]*<\/(think|thinking|reasoning)>/i, '');
        t = t.trim();
        const fence = t.match(/^```[a-z]*\n([\s\S]*?)\n```$/i);
        if (fence) t = fence[1].trim();
        const nameRe = new RegExp('^' + sheet.charName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*[:：]\\s*');
        t = t.replace(nameRe, '');
        return t.trim();
    }

    async function generate({ keywords, instruction }) {
        const sheet = await readSheets();
        const { systemPrompt, prompt } = buildPrompt(sheet, { keywords, instruction });
        state.lastPrompt = { systemPrompt, prompt };
        const raw = await callModel(systemPrompt, prompt, Number(S.maxTokens) || 4000);
        const text = cleanOutput(raw, sheet);
        if (!text) throw new Error('모델이 빈 답을 보냈습니다. 추론 모델이라면 설정에서 최대 토큰을 올려 보세요.');
        return text;
    }

    /* ---------- 저장 ---------- */
    // 저장한 뒤 서버에서 다시 읽어 와 정말 들어갔는지 확인한다
    async function mergeCharacter(sheet, patch, verify) {
        const c = ctx();
        const res = await fetch('/api/characters/merge-attributes', {
            method: 'POST',
            headers: c.getRequestHeaders(),
            body: JSON.stringify({ avatar: sheet.avatar, ...patch }),
        });
        if (!res.ok) throw new Error(`저장 실패 (${res.status})`);
        await c.getOneCharacter(sheet.avatar);
        const idx = ctx().characters.findIndex((x) => x.avatar === sheet.avatar);
        const ch = ctx().characters[idx];
        if (!ch || !verify(ch)) throw new Error('저장 요청은 보냈지만 카드에서 확인되지 않습니다. 새로고침 후 다시 시도해 주세요.');
        try { await c.eventSource.emit(c.eventTypes.CHARACTER_EDITED, { detail: { id: idx, character: ch } }); } catch { /* 무시 */ }
    }

    // 지금 채팅이 첫 메시지뿐일 때만 그 메시지의 스와이프로 넣을 수 있다
    function canSwipeIntoChat() {
        const c = ctx();
        return !c.groupId && c.characterId !== undefined && c.chat.length === 1 && !c.chat[0].is_user && !c.chat[0].is_system;
    }

    async function pushSwipe(text) {
        const c = ctx();
        const m = c.chat[0];
        const out = c.substituteParams(text);
        const info = () => ({ send_date: m.send_date, gen_started: void 0, gen_finished: void 0, extra: {} });
        if (!Array.isArray(m.swipes) || !m.swipes.length) { m.swipes = [m.mes]; m.swipe_id = 0; m.swipe_info = [info()]; }
        if (!Array.isArray(m.swipe_info)) m.swipe_info = m.swipes.map(info);
        let at = m.swipes.indexOf(out);
        if (at < 0) { m.swipes.push(out); m.swipe_info.push(info()); at = m.swipes.length - 1; }
        m.swipe_id = at;
        m.mes = out;
        await c.saveChat();
        await c.reloadCurrentChat();
    }

    // 카드에 저장한 뒤, 열려 있는 채팅에도 보이게 한다. 반영 여부를 문구로 돌려준다.
    async function reflectInChat(text) {
        if (!canSwipeIntoChat()) return ' 지금 열린 채팅은 이미 대화가 진행돼 그대로 두었습니다. 새 채팅부터 나옵니다.';
        try { await pushSwipe(text); return ' 지금 채팅의 첫 메시지에도 넣었습니다.'; } catch (e) { console.error('[Greeting Generator]', e); return ' 지금 채팅에는 넣지 못했습니다. 새 채팅부터 나옵니다.'; }
    }

    async function saveAsAlternate(text) {
        const sheet = await readSheets();
        await mergeCharacter(sheet, { data: { alternate_greetings: [...sheet.rawAlts, text] } },
            (ch) => Array.isArray(ch.data?.alternate_greetings) && ch.data.alternate_greetings.includes(text));
        const note = await reflectInChat(text);
        toastr.success(`카드의 추가 그리팅 ${sheet.rawAlts.length + 1}번으로 저장했습니다.${note}`, '그리팅 생성기', { timeOut: 7000 });
    }

    async function saveAsFirst(text) {
        const c = ctx();
        const sheet = await readSheets();
        const old = sheet.rawFirstMes.trim();
        if (old) {
            const ok = await c.callGenericPopup('첫 메시지를 이 그리팅으로 바꿉니다.<br>기존 첫 메시지는 지우지 않고 추가 그리팅으로 옮깁니다.', c.POPUP_TYPE.CONFIRM);
            if (!ok) return;
        }
        const patch = { first_mes: text, data: { first_mes: text } };
        if (old) patch.data.alternate_greetings = [...sheet.rawAlts, sheet.rawFirstMes];
        await mergeCharacter(sheet, patch, (ch) => ch.first_mes === text);
        if (ctx().characterId !== undefined && Number(ctx().characterId) === sheet.chid) $('#firstmessage_textarea').val(text);
        const note = await reflectInChat(text);
        toastr.success(`${old ? '카드의 첫 메시지를 바꾸고, 기존 것은 추가 그리팅으로 옮겼습니다.' : '카드의 첫 메시지로 저장했습니다.'}${note}`, '그리팅 생성기', { timeOut: 7000 });
    }

    async function addToChat(text) {
        if (!canSwipeIntoChat()) throw new Error('첫 메시지만 있는 채팅에서만 쓸 수 있습니다.');
        // 실리태번은 첫 메시지뿐인 채팅을 카드가 저장될 때마다 카드 내용으로 다시 만든다.
        // 카드에 없는 그리팅을 넣었으니, 다시 만들지 않도록 '손댄 채팅'으로 표시해 둔다.
        const c = ctx();
        c.chatMetadata.tainted = true;
        await c.saveMetadata();
        await pushSwipe(text);
        const m = ctx().chat[0];
        toastr.success(`지금 채팅의 첫 메시지에 스와이프 ${m.swipe_id + 1}/${m.swipes.length}번으로 넣었습니다. 카드에는 저장하지 않았습니다.`, '그리팅 생성기', { timeOut: 7000 });
    }

    /* ---------- 패널 ---------- */
    let $panel = null;

    function panelHtml() {
        return `
<div id="gg-panel">
  <div class="gg-head">
    <i class="fa-solid fa-feather"></i>
    <div class="gg-title">그리팅 생성기</div>
    <div class="gg-ver">v${VERSION}</div>
  </div>
  <div class="gg-sheets" data-gg="sheets"></div>

  <div class="gg-sec">
    <div class="gg-label">키워드 <span class="gg-hint">골라도 되고 비워도 됩니다</span>
      <div class="gg-mini" role="button" tabindex="0" data-gg="random" title="키워드 무작위로 고르기"><i class="fa-solid fa-dice"></i></div>
      <div class="gg-mini" role="button" tabindex="0" data-gg="clear" title="선택 지우기"><i class="fa-solid fa-xmark"></i></div>
    </div>
    <div data-gg="chips"></div>
  </div>

  <div class="gg-sec">
    <div class="gg-label">직접 지시 <span class="gg-hint">비우면 AI가 상황을 고릅니다</span></div>
    <textarea class="gg-input text_pole" data-gg="instruction" rows="3" placeholder="예: 비 오는 날 우산 없이 서 있는 장면으로. 캐릭터가 먼저 말을 건다."></textarea>
  </div>

  <div class="gg-sec">
    <div class="gg-label gg-fold" role="button" tabindex="0" data-gg="styletoggle" aria-expanded="false">
      <i class="fa-solid fa-chevron-right gg-chev"></i><span>문체</span>
      <span class="gg-hint" data-gg="stylesum"></span>
      <div class="gg-mini" role="button" tabindex="0" data-gg="styleclear" title="문체 선택 지우기"><i class="fa-solid fa-xmark"></i></div>
    </div>
    <div data-gg="stylebody" hidden>
      <div data-gg="stylechips"></div>
      <textarea class="gg-input text_pole" data-gg="styletext" rows="2" placeholder="문체 직접 입력. 예: 짧은 문장으로 담담하게, 비유는 아껴서"></textarea>
    </div>
  </div>

  <div class="gg-sec gg-opts">
    <div class="gg-seg" data-gg="length"></div>
    <div class="gg-seg" data-gg="lang" title="고른 언어로 그리팅을 씁니다. 고른 것을 다시 누르면 풀리고, 카드의 언어를 따릅니다."></div>
    <div class="gg-toggle" role="button" tabindex="0" data-gg="imp" title="켜면 유저의 대사와 행동도 쓸 수 있습니다. 꺼도 직접 지시한 내용은 따릅니다.">
      <span class="gg-switch"></span><span>유저 사칭 허용</span>
    </div>
    <div class="gg-toggle" role="button" tabindex="0" data-gg="tr" title="결과가 한국어가 아니면 읽기용 한글 번역을 같이 보여 줍니다. 생성할 때마다 모델을 한 번 더 부릅니다.">
      <span class="gg-switch"></span><span>한글 번역 보기</span>
    </div>
  </div>

  <div class="gg-actions">
    <div class="gg-btn gg-primary" role="button" tabindex="0" data-gg="go"><i class="fa-solid fa-wand-magic-sparkles"></i><span>생성</span></div>
    <div class="gg-status" data-gg="status"></div>
  </div>

  <div class="gg-result" data-gg="resultbox" hidden>
    <div class="gg-label">결과 <span class="gg-hint">고쳐 쓴 뒤 저장할 수 있습니다</span>
      <div class="gg-nav">
        <div class="gg-mini" role="button" tabindex="0" data-gg="prev" title="이전 결과"><i class="fa-solid fa-chevron-left"></i></div>
        <span data-gg="count"></span>
        <div class="gg-mini" role="button" tabindex="0" data-gg="next" title="다음 결과"><i class="fa-solid fa-chevron-right"></i></div>
      </div>
    </div>
    <textarea class="gg-input gg-out text_pole" data-gg="out" rows="12"></textarea>
    <div class="gg-trans" data-gg="transbox" hidden>
      <div class="gg-label">한글 번역 <span class="gg-hint">읽기용입니다. 저장·복사·채팅에는 위의 원문만 들어갑니다</span>
        <div class="gg-mini" role="button" tabindex="0" data-gg="retrans" title="다시 번역"><i class="fa-solid fa-rotate"></i></div>
      </div>
      <div class="gg-transtext" data-gg="transtext"></div>
    </div>
    <div class="gg-save">
      <div class="gg-btn" role="button" tabindex="0" data-gg="alt"><i class="fa-solid fa-plus"></i><span>추가 그리팅으로 저장</span></div>
      <div class="gg-btn" role="button" tabindex="0" data-gg="first"><i class="fa-solid fa-pen-nib"></i><span>첫 메시지로</span></div>
      <div class="gg-btn" role="button" tabindex="0" data-gg="chat"><i class="fa-solid fa-comment-dots"></i><span>지금 채팅에 넣기</span></div>
      <div class="gg-btn" role="button" tabindex="0" data-gg="copy"><i class="fa-solid fa-copy"></i><span>복사</span></div>
    </div>
  </div>
</div>`;
    }

    const q = (name) => $panel.find(`[data-gg="${name}"]`);

    function renderChips() {
        const groups = parseKeywords();
        const html = groups.map((g) => `
<div class="gg-chiprow">${g.name ? `<span class="gg-group">${esc(g.name)}</span>` : ''}
  <div class="gg-chips">${g.items.map((k) => `<div class="gg-chip${state.selected.has(k.label) ? ' gg-sel' : ''}" role="button" tabindex="0" aria-pressed="${state.selected.has(k.label)}" data-k="${esc(k.label)}">${esc(k.label)}</div>`).join('')}</div>
</div>`).join('');
        q('chips').html(html || '<div class="gg-hint">설정에서 키워드를 추가할 수 있습니다.</div>');
    }

    function renderStyle() {
        const groups = parseKeywords(S.styles);
        const valid = new Set(groups.flatMap((g) => g.items.map((k) => k.label)));
        const sel = (S.styleSel || []).filter((k) => valid.has(k));
        const has = (k) => sel.includes(k);
        q('stylechips').html(groups.map((g) => `
<div class="gg-chiprow">${g.name ? `<span class="gg-group">${esc(g.name)}</span>` : ''}
  <div class="gg-chips">${g.items.map((k) => `<div class="gg-chip gg-style${has(k.label) ? ' gg-sel' : ''}" role="button" tabindex="0" aria-pressed="${has(k.label)}" data-k="${esc(k.label)}">${esc(k.label)}</div>`).join('')}</div>
</div>`).join(''));
        const custom = String(S.styleText || '').trim();
        const parts = [...sel];
        if (custom) parts.push('직접 입력');
        q('stylesum').text(parts.length ? parts.join(', ') : '비우면 카드의 기존 문체를 따릅니다');
        q('stylesum').toggleClass('gg-on', parts.length > 0);
        q('styleclear').toggle(parts.length > 0);
        q('stylebody').prop('hidden', !S.styleOpen);
        q('styletoggle').attr('aria-expanded', String(!!S.styleOpen)).toggleClass('gg-open', !!S.styleOpen);
    }

    // 설정의 '출력 언어'가 English/Korean이면 그 버튼이 켜진 것으로 본다. 그 밖의 값이나 빈 값이면 둘 다 꺼짐.
    function langKey() {
        const v = String(S.language || '').trim().toLowerCase();
        return Object.keys(LANGS).find((k) => LANGS[k].match.includes(v)) || '';
    }

    function renderOpts() {
        q('length').html(Object.entries(LENGTHS).map(([k, v]) => `<div class="gg-segitem${S.length === k ? ' gg-sel' : ''}" role="button" tabindex="0" data-len="${k}">${v.label}</div>`).join(''));
        const lang = langKey();
        q('lang').html(Object.entries(LANGS).map(([k, v]) => `<div class="gg-segitem${lang === k ? ' gg-sel' : ''}" role="button" tabindex="0" aria-pressed="${lang === k}" data-lang="${k}">${v.label}</div>`).join(''));
        q('imp').toggleClass('gg-on', !!S.allowImpersonation).attr('aria-pressed', String(!!S.allowImpersonation));
        q('tr').toggleClass('gg-on', !!S.translate).attr('aria-pressed', String(!!S.translate));
    }

    async function renderSheets() {
        try {
            const s = await readSheets();
            const charLen = (s.description + s.personality + s.scenario).length;
            q('sheets').removeClass('gg-err').html(
                `<span><i class="fa-solid fa-masks-theater"></i> ${esc(s.charName)} <em>${charLen.toLocaleString()}자</em></span>` +
                `<span><i class="fa-solid fa-user"></i> ${esc(s.userName)} <em>${s.persona ? s.persona.length.toLocaleString() + '자' : '시트 없음'}</em></span>`);
            q('go').removeClass('gg-disabled');
        } catch (e) {
            q('sheets').addClass('gg-err').text(e.message);
            q('go').addClass('gg-disabled');
        }
    }

    function renderResult() {
        const has = state.index >= 0 && state.results.length > 0;
        q('resultbox').prop('hidden', !has);
        if (!has) return;
        q('out').val(state.results[state.index]);
        q('count').text(`${state.index + 1} / ${state.results.length}`);
        q('prev').toggleClass('gg-disabled', state.index <= 0);
        q('next').toggleClass('gg-disabled', state.index >= state.results.length - 1);
        q('chat').toggleClass('gg-disabled', !canSwipeIntoChat());
        renderTrans();
    }

    function renderTrans() {
        if (!$panel) return;
        const i = state.index;
        const tr = state.trans[i];
        const show = !!S.translate && i >= 0 && !!tr && tr.status !== 'skip';
        q('transbox').prop('hidden', !show);
        if (!show) return;
        const cur = String(state.results[i] ?? '').trim();
        const $t = q('transtext').removeClass('gg-dim');
        if (tr.status === 'busy') $t.addClass('gg-dim').text('번역하는 중…');
        else if (tr.status === 'error') $t.addClass('gg-dim').text('번역하지 못했습니다. 오른쪽 버튼으로 다시 시도할 수 있습니다.');
        else $t.text(tr.text + (tr.src !== cur ? '\n\n(원문을 고친 뒤의 번역이 아닙니다. 오른쪽 버튼으로 다시 번역할 수 있습니다.)' : ''));
        q('retrans').toggleClass('gg-disabled', tr.status === 'busy');
    }

    function setBusy(b) {
        state.busy = b;
        const $go = q('go');
        $go.toggleClass('gg-busy', b);
        $go.find('i').attr('class', b ? 'fa-solid fa-stop' : 'fa-solid fa-wand-magic-sparkles');
        $go.find('span').text(b ? '중지' : (state.results.length ? '다시 생성' : '생성'));
        q('status').text(b ? '쓰는 중…' : '');
    }

    async function onGo() {
        if (q('go').hasClass('gg-disabled')) return;
        if (state.busy) {
            state.runId++;
            try { ctx().stopGeneration?.(); } catch { /* 무시 */ }
            setBusy(false);
            q('status').text('중지했습니다.');
            return;
        }
        const run = ++state.runId;
        setBusy(true);
        try {
            const text = await generate({ keywords: [...state.selected], instruction: state.instruction.trim() });
            if (run !== state.runId) return;
            state.results.push(text);
            state.index = state.results.length - 1;
            setBusy(false);
            renderResult();
            q('resultbox')[0]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            if (S.translate) translateAt(state.index);
            // 문장이 끝나지 않은 채로 멈췄으면 출력 토큰 한도에 걸린 것일 가능성이 크다
            if (!/[.!?…~"'”’」』*)\]。！？—]$/.test(text)) {
                q('status').text(`끝이 잘린 것 같습니다. 설정의 최대 토큰(지금 ${Number(S.maxTokens) || 4000})을 올려 보세요.`);
            }
        } catch (e) {
            if (run !== state.runId) return;
            console.error('[Greeting Generator]', e);
            setBusy(false);
            q('status').text(e?.message || '생성에 실패했습니다.');
            toastr.error(e?.message || '생성에 실패했습니다.', '그리팅 생성기');
        }
    }

    async function withText(fn) {
        const text = String(q('out').val() || '').trim();
        if (!text) return;
        try { await fn(text); } catch (e) { console.error('[Greeting Generator]', e); toastr.error(e?.message || '실패했습니다.', '그리팅 생성기'); }
        renderResult();
    }

    // http(보안 연결 아님)로 접속하면 navigator.clipboard가 없다 → 결과 칸을 선택해서 복사한다
    async function copyText(text) {
        let ok = false;
        try {
            if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); ok = true; }
        } catch { /* 아래 방식으로 다시 시도 */ }
        if (!ok) {
            const el = q('out')[0];
            el.focus();
            el.select();
            el.setSelectionRange(0, el.value.length);
            try { ok = document.execCommand('copy'); } catch { ok = false; }
            if (ok) { el.setSelectionRange(0, 0); el.blur(); }
        }
        if (ok) toastr.info('복사했습니다.', '그리팅 생성기');
        else toastr.warning('자동 복사가 막혀 있습니다. 결과를 전체 선택해 두었으니 직접 복사해 주세요.', '그리팅 생성기');
    }

    function buildPanel() {
        $panel = $(panelHtml());
        const act = (sel, fn) => {
            $panel.on('click', sel, function (e) { if ($(this).hasClass('gg-disabled')) return; fn.call(this, e); });
            $panel.on('keydown', sel, function (e) {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault(); e.stopPropagation();
                if (!$(this).hasClass('gg-disabled')) fn.call(this, e);
            });
        };
        act('.gg-chip', function () {
            const k = String($(this).data('k'));
            if ($(this).hasClass('gg-style')) {
                const sel = new Set(S.styleSel || []);
                if (sel.has(k)) sel.delete(k);
                else {
                    // '하나만 고르기' 묶음이면 같은 묶음의 다른 선택을 푼다
                    const g = parseKeywords(S.styles).find((x) => x.items.some((i) => i.label === k));
                    if (g?.single) g.items.forEach((i) => sel.delete(i.label));
                    sel.add(k);
                }
                S.styleSel = [...sel];
                save();
                renderStyle();
                return;
            }
            if (state.selected.has(k)) state.selected.delete(k); else state.selected.add(k);
            renderChips();
        });
        act('[data-gg="styleclear"]', (e) => {
            e.stopPropagation();
            S.styleSel = []; S.styleText = ''; save();
            q('styletext').val('');
            renderStyle();
        });
        act('[data-gg="styletoggle"]', (e) => {
            if ($(e.target).closest('[data-gg="styleclear"]').length) return;
            S.styleOpen = !S.styleOpen; save(); renderStyle();
        });
        $panel.on('input', '[data-gg="styletext"]', function () { S.styleText = String($(this).val()); save(); renderStyle(); });
        act('[data-gg="random"]', () => {
            const groups = parseKeywords();
            state.selected.clear();
            for (const g of groups.slice(0, 3)) state.selected.add(g.items[Math.floor(Math.random() * g.items.length)].label);
            renderChips();
        });
        act('[data-gg="clear"]', () => { state.selected.clear(); renderChips(); });
        act('.gg-segitem[data-lang]', function () {
            const k = String($(this).data('lang'));
            S.language = langKey() === k ? '' : LANGS[k].value;
            save(); renderOpts(); $('#gg_set_lang').val(S.language);
        });
        act('.gg-segitem[data-len]', function () { S.length = String($(this).data('len')); save(); renderOpts(); });
        act('[data-gg="imp"]', () => { S.allowImpersonation = !S.allowImpersonation; save(); renderOpts(); $('#gg_set_imp').prop('checked', S.allowImpersonation); });
        act('[data-gg="tr"]', () => {
            S.translate = !S.translate; save(); renderOpts(); $('#gg_set_translate').prop('checked', S.translate);
            if (S.translate && state.index >= 0 && !state.trans[state.index]) translateAt(state.index); else renderTrans();
        });
        act('[data-gg="retrans"]', () => { if (state.index >= 0) translateAt(state.index, true); });
        act('[data-gg="go"]', onGo);
        const show = (d) => { state.index += d; renderResult(); if (S.translate && !state.trans[state.index]) translateAt(state.index); };
        act('[data-gg="prev"]', () => show(-1));
        act('[data-gg="next"]', () => show(1));
        act('[data-gg="alt"]', () => withText(saveAsAlternate));
        act('[data-gg="first"]', () => withText(saveAsFirst));
        act('[data-gg="chat"]', () => withText(addToChat));
        act('[data-gg="copy"]', () => withText(copyText));
        $panel.on('input', '[data-gg="instruction"]', function () { state.instruction = String($(this).val()); });
        $panel.on('input', '[data-gg="out"]', function () { if (state.index >= 0) { state.results[state.index] = String($(this).val()); renderTrans(); } });
        // 팝업이 Enter로 닫히지 않게 한다
        $panel.on('keydown', 'textarea', (e) => { if (e.key === 'Enter') e.stopPropagation(); });
    }

    let lastAvatar = null;
    async function openPanel() {
        const c = ctx();
        if (!$panel) buildPanel();
        const avatar = c.characters[c.characterId]?.avatar ?? null;
        if (avatar !== lastAvatar) { state.results = []; state.trans = []; state.index = -1; lastAvatar = avatar; }
        renderChips();
        renderOpts();
        q('styletext').val(S.styleText || '');
        renderStyle();
        q('instruction').val(state.instruction);
        setBusy(state.busy);
        renderResult();
        renderSheets();
        await c.callGenericPopup($panel, c.POPUP_TYPE.TEXT, '', { wide: true, large: true, okButton: '닫기', allowVerticalScrolling: true });
    }

    /* ---------- 설정 ---------- */
    function buildSettings() {
        const html = `
<div class="gg-settings">
  <div class="inline-drawer">
    <div class="inline-drawer-toggle inline-drawer-header">
      <b>그리팅 생성기 <small>v${VERSION}</small></b>
      <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
    </div>
    <div class="inline-drawer-content"><div class="gg-set-body">
      <div class="menu_button menu_button_icon" id="gg_set_open"><i class="fa-solid fa-feather"></i><span>생성기 열기</span></div>
      <label for="gg_set_profile">연결 프로필 <small>(비우면 지금 연결된 메인 모델)</small></label>
      <select id="gg_set_profile" class="text_pole"></select>
      <label for="gg_set_max">최대 토큰 <small>(그리팅이 중간에 끊기면 올리기)</small></label>
      <input id="gg_set_max" type="number" class="text_pole" min="200" max="16000" step="100">
      <label for="gg_set_lang">출력 언어 <small>(비우면 카드 언어를 따름)</small></label>
      <input id="gg_set_lang" type="text" class="text_pole" placeholder="예: Korean">
      <label class="checkbox_label" for="gg_set_imp"><input id="gg_set_imp" type="checkbox"><span>유저 사칭 허용</span></label>
      <label class="checkbox_label" for="gg_set_existing"><input id="gg_set_existing" type="checkbox"><span>기존 그리팅을 문체 참고로 넣기 (같은 장면은 피함)</span></label>
      <label class="checkbox_label" for="gg_set_macro"><input id="gg_set_macro" type="checkbox"><span>유저 이름을 {{user}}로 적게 하기</span></label>
      <label class="checkbox_label" for="gg_set_translate"><input id="gg_set_translate" type="checkbox"><span>결과가 한국어가 아니면 읽기용 한글 번역 같이 보기 (모델 호출 1회 추가, 번역은 저장되지 않음)</span></label>
      <label for="gg_set_keywords">키워드 버튼 <small>(한 줄에 "묶음: 키워드, 키워드". 새로 넣는 키워드는 "표시=english"로 모델에 보낼 영어 문구를 정할 수 있음)</small></label>
      <textarea id="gg_set_keywords" class="text_pole" rows="4"></textarea>
      <label for="gg_set_styles">문체 버튼 <small>(형식은 위와 같음. 묶음 이름 끝에 *를 붙이면 그 묶음에서 하나만 고를 수 있음)</small></label>
      <textarea id="gg_set_styles" class="text_pole" rows="4"></textarea>
      <label for="gg_set_prompt">기본 프롬프트</label>
      <textarea id="gg_set_prompt" class="text_pole" rows="10"></textarea>
      <label for="gg_set_ruleoff">사칭 금지일 때 붙는 규칙</label>
      <textarea id="gg_set_ruleoff" class="text_pole" rows="5"></textarea>
      <label for="gg_set_ruleon">사칭 허용일 때 붙는 규칙</label>
      <textarea id="gg_set_ruleon" class="text_pole" rows="3"></textarea>
      <div class="menu_button menu_button_icon" id="gg_set_reset"><i class="fa-solid fa-rotate"></i><span>프롬프트·키워드 기본값으로</span></div>
    </div></div>
  </div>
</div>`;
        $('#extensions_settings').append(html);

        const fillProfiles = () => {
            const $s = $('#gg_set_profile').empty().append('<option value="">메인 모델 사용</option>');
            for (const p of getProfiles()) $s.append($('<option>').val(p.id).text(p.name));
            $s.val(S.profileId || '');
            if ($s.val() !== (S.profileId || '')) $s.val('');
        };
        const fillTexts = () => {
            $('#gg_set_keywords').val(S.keywords);
            $('#gg_set_styles').val(S.styles);
            $('#gg_set_prompt').val(S.prompt);
            $('#gg_set_ruleoff').val(S.ruleOff);
            $('#gg_set_ruleon').val(S.ruleOn);
        };
        fillProfiles();
        fillTexts();
        $('#gg_set_max').val(S.maxTokens);
        $('#gg_set_lang').val(S.language);
        $('#gg_set_imp').prop('checked', S.allowImpersonation);
        $('#gg_set_existing').prop('checked', S.useExisting);
        $('#gg_set_macro').prop('checked', S.userMacro);
        $('#gg_set_translate').prop('checked', S.translate);

        $('#gg_set_open').on('click', openPanel);
        $('#gg_set_profile').on('focus mousedown', fillProfiles).on('change', function () { S.profileId = String($(this).val()); save(); });
        $('#gg_set_max').on('input', function () { S.maxTokens = Math.max(200, Number($(this).val()) || 4000); save(); });
        $('#gg_set_lang').on('input', function () { S.language = String($(this).val()); save(); if ($panel) renderOpts(); });
        $('#gg_set_imp').on('change', function () { S.allowImpersonation = this.checked; save(); if ($panel) renderOpts(); });
        $('#gg_set_existing').on('change', function () { S.useExisting = this.checked; save(); });
        $('#gg_set_macro').on('change', function () { S.userMacro = this.checked; save(); });
        $('#gg_set_translate').on('change', function () { S.translate = this.checked; save(); if ($panel) { renderOpts(); renderTrans(); } });
        $('#gg_set_keywords').on('input', function () { S.keywords = String($(this).val()); save(); });
        $('#gg_set_styles').on('input', function () { S.styles = String($(this).val()); save(); });
        $('#gg_set_prompt').on('input', function () { S.prompt = String($(this).val()); save(); });
        $('#gg_set_ruleoff').on('input', function () { S.ruleOff = String($(this).val()); save(); });
        $('#gg_set_ruleon').on('input', function () { S.ruleOn = String($(this).val()); save(); });
        $('#gg_set_reset').on('click', () => {
            S.prompt = DEFAULT_PROMPT; S.ruleOff = RULE_NO_IMPERSONATION; S.ruleOn = RULE_IMPERSONATION_OK; S.keywords = DEFAULT_KEYWORDS; S.styles = DEFAULT_STYLES;
            save(); fillTexts();
            toastr.info('기본값으로 되돌렸습니다.', '그리팅 생성기');
        });
        const c = ctx();
        if (c.eventTypes.CONNECTION_PROFILE_LOADED) c.eventSource.on(c.eventTypes.CONNECTION_PROFILE_LOADED, fillProfiles);
    }

    /* ---------- 진입점 ---------- */
    function addEntryPoints() {
        if (!$('#gg_wand').length) {
            $('#extensionsMenu').append(`
<div id="gg_wand_container" class="extension_container">
  <div id="gg_wand" class="list-group-item flex-container flexGap5 interactable" tabindex="0" role="button">
    <div class="fa-solid fa-feather extensionsMenuExtensionButton"></div><span>그리팅 생성기</span>
  </div>
</div>`);
            $('#gg_wand').on('click', openPanel);
        }
        if (!$('#gg_card_btn').length) {
            const $btn = $('<div id="gg_card_btn" class="menu_button menu_button_icon margin0" title="그리팅 생성기"><i class="fa-solid fa-feather"></i><span>생성</span></div>');
            $('.open_alternate_greetings').first().after($btn);
            $btn.on('click', openPanel);
        }
    }

    function addSlashCommand() {
        const c = ctx();
        try {
            c.SlashCommandParser.addCommandObject(c.SlashCommand.fromProps({
                name: 'greeting',
                helpString: '그리팅을 만들어 돌려준다. 인수 없이 쓰면 생성기 창을 연다. 예: /greeting 비 오는 밤, 캐릭터가 먼저 찾아온다',
                unnamedArgumentList: [c.SlashCommandArgument.fromProps({ description: 'situation instruction', typeList: [c.ARGUMENT_TYPE.STRING], isRequired: false })],
                returns: '만들어진 그리팅',
                callback: async (_args, value) => {
                    const instruction = String(value || '').trim();
                    if (!instruction) { openPanel(); return ''; }
                    try { return await generate({ keywords: [], instruction }); } catch (e) { toastr.error(e?.message || '생성에 실패했습니다.', '그리팅 생성기'); return ''; }
                },
            }));
        } catch (e) { console.warn('[Greeting Generator] 슬래시 명령 등록 실패', e); }
    }

    jQuery(async () => {
        loadSettings();
        buildSettings();
        addEntryPoints();
        addSlashCommand();
        const c = ctx();
        c.eventSource.on(c.eventTypes.CHAT_CHANGED, () => {
            const avatar = ctx().characters[ctx().characterId]?.avatar ?? null;
            if (avatar !== lastAvatar) { state.results = []; state.trans = []; state.index = -1; lastAvatar = avatar; }
            if ($panel) { renderSheets(); renderResult(); }
        });
        globalThis.GreetingGenerator = { state, get settings() { return S; }, open: openPanel, buildPrompt, readSheets };
    });
})();
