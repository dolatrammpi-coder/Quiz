/* Bilingual daily quiz UI, shared by December 20–30; question data stays in each page. */
let questions = [...allQuestionsData];
        let currentLanguage = 'hi';
        let currentIndex = 0;
        let userAnswers = {};
        let timerInterval;
        let secondsElapsed = 0;

        const favoriteStorageKey = 'quiz_favorites_v1:' + window.location.pathname;
        const reviewedQuestions = new Set();

        function getFavoriteQuestions() {
            try {
                const saved = JSON.parse(localStorage.getItem(favoriteStorageKey) || '[]');
                return new Set(Array.isArray(saved) ? saved.map(String) : []);
            } catch (e) { return new Set(); }
        }
        function saveFavoriteQuestions(set) {
            try { localStorage.setItem(favoriteStorageKey, JSON.stringify([...set])); } catch (e) {}
        }
        function updateQuestionTools(q) {
            const favoriteBtn = document.getElementById('favorite-btn');
            const reviewBtn = document.getElementById('review-btn');
            if (!favoriteBtn || !reviewBtn || !q) return;
            const qid = String(q.id);
            const isFavorite = getFavoriteQuestions().has(qid);
            const isReviewed = reviewedQuestions.has(qid);
            favoriteBtn.textContent = isFavorite ? '♥' : '♡';
            favoriteBtn.classList.toggle('active-favorite', isFavorite);
            reviewBtn.textContent = isReviewed ? '★' : '☆';
            reviewBtn.classList.toggle('active-review', isReviewed);
        }
        function toggleFavorite() {
            const q = questions[currentIndex];
            if (!q) return;
            const favorites = getFavoriteQuestions();
            const qid = String(q.id);
            if (favorites.has(qid)) favorites.delete(qid); else favorites.add(qid);
            saveFavoriteQuestions(favorites);
            updateQuestionTools(q);
        }
        function toggleReview() {
            const q = questions[currentIndex];
            if (!q) return;
            const qid = String(q.id);
            if (reviewedQuestions.has(qid)) reviewedQuestions.delete(qid); else reviewedQuestions.add(qid);
            updateQuestionTools(q);
        }
        document.getElementById('favorite-btn').onclick = toggleFavorite;
        document.getElementById('review-btn').onclick = toggleReview;

        function cancelAutoNextAdvance() {
            if (window.__lagaleAutoNextTimer) { clearTimeout(window.__lagaleAutoNextTimer); window.__lagaleAutoNextTimer = null; }
        }
        function scheduleAutoNextAdvance(questionId, questionIndex, delay) {
            cancelAutoNextAdvance();
            const toggle = document.getElementById('autoNextToggle');
            if (!toggle || !toggle.checked || questionIndex >= questions.length - 1) return;
            const waitMs = Number.isFinite(delay) ? delay : 1800;
            window.__lagaleAutoNextTimer = setTimeout(() => {
                window.__lagaleAutoNextTimer = null;
                const activeToggle = document.getElementById('autoNextToggle');
                const activeQuestion = questions[currentIndex];
                if (!activeToggle || !activeToggle.checked) return;
                if (currentIndex !== questionIndex || !activeQuestion || activeQuestion.id !== questionId) return;
                if (userAnswers[questionId] === undefined || currentIndex >= questions.length - 1) return;
                currentIndex++;
                renderQuestion();
                renderPalette();
            }, waitMs);
        }
        document.addEventListener('change', function (event) {
            const toggle = event.target;
            if (toggle && toggle.id === 'autoNextToggle' && !toggle.checked) cancelAutoNextAdvance();
        });

        function initQuiz() {
            if(questions.length === 0) {
                document.getElementById('question-text').innerText = "कोई प्रश्न नहीं मिला। कृपया JSON चेक करें।";
                return;
            }
            renderQuestion();
            renderPalette();
            startTime();
        }
        function renderQuestion() {
            cancelAutoNextAdvance();
            if(questions.length === 0) return;
            const q = questions[currentIndex];
            updateQuestionTools(q);
            const qContainer = document.getElementById('q-text-container');
            qContainer.style.opacity = '0';
            document.getElementById('question-number').innerText = (currentLanguage === 'hi' ? 'प्रश्न ' : 'Question ') + (currentIndex + 1) + ' / ' + questions.length;
            document.getElementById('question-text').innerText = q.q[currentLanguage];
            const optionsList = document.getElementById('options-list');
            optionsList.innerHTML = '';
            q.options[currentLanguage].forEach((opt, index) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.disabled = userAnswers[q.id] !== undefined;
                let extraClasses = 'bg-white border-gray-100';
                let icon = '';
                if (userAnswers[q.id] !== undefined) {
                    if (index === q.correct) extraClasses = 'option-correct';
                    if (userAnswers[q.id] === index && index !== q.correct) extraClasses = 'option-wrong';
                    if (userAnswers[q.id] === index) icon = index === q.correct ? '<i class="fas fa-check-circle"></i>' : '<i class="fas fa-times-circle"></i>';
                }
                btn.className = 'option-card p-2.5 rounded-xl border-2 flex justify-between items-center mb-2 ' + extraClasses;
                btn.innerHTML = '<span class="font-medium option-text" style="font-size:15px;">' + (index + 1) + '. ' + opt + '</span>' + icon;
                btn.onclick = () => selectOption(index);
                optionsList.appendChild(btn);
            });
            const explContainer = document.getElementById('explanation-container');
            const explText = document.getElementById('explanation-text');
            if (userAnswers[q.id] !== undefined && q.explanation[currentLanguage]) {
                explText.innerHTML = q.explanation[currentLanguage] + '<p class="mt-2 text-xs font-semibold text-slate-500"><strong>' + (currentLanguage === 'hi' ? 'स्रोत: ' : 'Source: ') + q.source + '</strong></p>';
                explContainer.classList.remove('hidden');
                explContainer.style.visibility = 'visible';
                explText.scrollTop = 0;
            } else {
                explText.innerHTML = '';
                explContainer.classList.add('hidden');
                explContainer.style.visibility = 'hidden';
            }
            document.querySelectorAll('.palette-btn').forEach(btn => btn.classList.remove('palette-current'));
            const currentBtn = document.querySelector('[data-idx="' + currentIndex + '"]');
            if (currentBtn) currentBtn.classList.add('palette-current');
            document.getElementById('prev-btn').disabled = currentIndex === 0;
            document.getElementById('next-btn').disabled = currentIndex === questions.length - 1;
            setTimeout(() => { qContainer.style.opacity = '1'; }, 10);
        }
        function selectOption(idx) {
            const q = questions[currentIndex];
            if (!q || userAnswers[q.id] !== undefined) return;
            cancelAutoNextAdvance();
            userAnswers[q.id] = idx;
            renderQuestion();
            renderPalette();
            scheduleAutoNextAdvance(q.id, currentIndex, 1800);
        }
        function renderPalette() {
            const palette = document.getElementById('question-palette');
            palette.innerHTML = '';
            questions.forEach((q, index) => {
                const btn = document.createElement('button');
                const isAnswered = userAnswers[q.id] !== undefined;
                let answerClass = 'bg-gray-200 text-gray-600';
                if (isAnswered) answerClass = userAnswers[q.id] === q.correct ? 'palette-correct' : 'palette-wrong';
                btn.className = 'palette-btn ' + answerClass + (index === currentIndex ? ' palette-current' : '');
                btn.innerText = index + 1;
                btn.setAttribute('data-idx', index);
                if (isAnswered) {
                    const isCorrectAnswer = userAnswers[q.id] === q.correct;
                    btn.style.setProperty('background-color', isCorrectAnswer ? '#16a34a' : '#dc2626', 'important');
                    btn.style.setProperty('color', '#ffffff', 'important');
                    btn.style.setProperty('border-color', isCorrectAnswer ? '#15803d' : '#b91c1c', 'important');
                }
                btn.onclick = () => { currentIndex = index; renderQuestion(); };
                palette.appendChild(btn);
            });
        }
        function startTime() {
            clearInterval(timerInterval);
            timerInterval = setInterval(() => {
                secondsElapsed++;
                let m = Math.floor(secondsElapsed / 60).toString().padStart(2, '0');
                let s = (secondsElapsed % 60).toString().padStart(2, '0');
                document.getElementById('timer').innerText = m + ':' + s;
            }, 1000);
        }
        function nextQuestion() { if(currentIndex < questions.length - 1) { currentIndex++; renderQuestion(); } }
        function prevQuestion() { if(currentIndex > 0) { currentIndex--; renderQuestion(); } }
        function shuffleQuiz() { questions.sort(() => Math.random() - 0.5); currentIndex = 0; userAnswers = {}; renderQuestion(); renderPalette(); }
        function checkSubmission() {
            cancelAutoNextAdvance();
            clearInterval(timerInterval);
            let correctCount = 0, wrongCount = 0, leftCount = 0;
            questions.forEach(q => {
                if(userAnswers[q.id] === undefined) leftCount++;
                else if(userAnswers[q.id] === q.correct) correctCount++;
                else wrongCount++;
            });
            const percent = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
            document.getElementById('result-score').innerText = 'आपका स्कोर: ' + percent + '%';
            document.getElementById('stat-correct').innerText = 'सही: ' + correctCount;
            document.getElementById('stat-wrong').innerText = 'गलत: ' + wrongCount;
            document.getElementById('stat-left').innerText = 'छूटे: ' + leftCount;
            const notice = document.getElementById('retest-notice');
            if (notice) notice.classList.add('hidden');
            document.getElementById('result-modal').classList.remove('hidden');
        }
        function retestWrongOnly() {
            const failedQuestions = allQuestionsData.filter(q => userAnswers[q.id] !== q.correct);
            if(failedQuestions.length === 0) {
                const notice = document.getElementById('retest-notice');
                if (notice) { notice.textContent = "सभी उत्तर सही हैं! कोई गलत या छूटा हुआ प्रश्न नहीं बचा।"; notice.classList.remove('hidden'); }
                return;
            }
            questions = failedQuestions; currentIndex = 0; userAnswers = {}; secondsElapsed = 0;
            document.getElementById('result-modal').classList.add('hidden');
            initQuiz();
        }
        function restartQuiz() {
            questions = [...allQuestionsData]; currentIndex = 0; userAnswers = {}; secondsElapsed = 0;
            document.getElementById('result-modal').classList.add('hidden');
            initQuiz();
        }
        function showAnalysisModal() {
            const container = document.getElementById('analysis-content');
            container.innerHTML = '';
            allQuestionsData.forEach((q, i) => {
                const userAnswerIdx = userAnswers[q.id];
                const isCorrect = userAnswerIdx === q.correct;
                const isSkipped = userAnswerIdx === undefined;
                let statusHtml = isCorrect ? '<span class="text-green-600 font-bold bg-green-100 px-2 py-1 rounded text-xs"><i class="fas fa-check-circle"></i> सही उत्तर</span>' : (isSkipped ? '<span class="text-gray-500 font-bold bg-gray-200 px-2 py-1 rounded text-xs"><i class="fas fa-minus-circle"></i> छोड़ दिया</span>' : '<span class="text-red-600 font-bold bg-red-100 px-2 py-1 rounded text-xs"><i class="fas fa-times-circle"></i> गलत उत्तर</span>');
                let userSelectedText = isSkipped ? "आपने कोई उत्तर नहीं दिया" : q.options[currentLanguage][userAnswerIdx];
                let correctAnswerText = q.options[currentLanguage][q.correct];
                let explHtml = q.explanation[currentLanguage] ? `<div class="mt-3 p-3 bg-blue-50 border-l-4 border-blue-500 text-sm text-gray-700 rounded-r"><strong>व्याख्या:</strong> ${q.explanation[currentLanguage]}</div>` : '';
                container.innerHTML += `<div class="mb-4 p-4 bg-white border border-gray-200 rounded-xl shadow-sm"><p class="font-bold text-gray-800 mb-3 text-sm sm:text-base">${i + 1}. ${q.q[currentLanguage]}</p><div class="mb-2">${statusHtml}</div><div class="text-sm text-gray-700 mb-1"><strong>आपका उत्तर:</strong> <span class="${isCorrect ? 'text-green-600 font-semibold' : (isSkipped ? 'text-gray-500' : 'text-red-600 font-semibold')}">${userSelectedText}</span></div><div class="text-sm text-green-700 mb-2"><strong>सही उत्तर:</strong> <span class="font-semibold">${correctAnswerText}</span></div>${explHtml}</div>`;
            });
            document.getElementById('result-modal').classList.add('hidden');
            document.getElementById('analysis-modal').classList.remove('hidden');
        }
        function closeAnalysisModal() { document.getElementById('analysis-modal').classList.add('hidden'); document.getElementById('result-modal').classList.remove('hidden'); }
        function openQuestionList() { cancelAutoNextAdvance();
            const listContent = document.getElementById('list-content');
            listContent.innerHTML = '';
            questions.forEach((q, i) => {
                const correctOpt = q.options[currentLanguage][q.correct] !== undefined ? q.options[currentLanguage][q.correct] : "उत्तर उपलब्ध नहीं";
                listContent.innerHTML += `<div class="p-4 bg-gray-50 border border-gray-200 rounded-xl"><p class="font-bold text-gray-800 mb-2">${i+1}. ${q.q[currentLanguage]}</p><p class="font-semibold cursor-pointer bg-gray-300 text-transparent rounded-lg px-3 py-1.5 select-none transition-all duration-300 inline-block" onclick="this.classList.remove('bg-gray-300', 'text-transparent'); this.classList.add('text-emerald-700');"><i class="fas fa-check-circle mr-1"></i> ${correctOpt}</p></div>`;
            });
            document.getElementById('list-modal').classList.remove('hidden');
        }
        function closeListModal() { document.getElementById('list-modal').classList.add('hidden'); }
        let fcIndex = 0;
        function openFlashcardMode() { cancelAutoNextAdvance(); fcIndex = 0; renderFc(); document.getElementById('flashcard-modal').classList.remove('hidden'); }
        function closeFlashcardModal() { document.getElementById('flashcard-modal').classList.add('hidden'); }
        function renderFc() {
            if(questions.length === 0) return;
            const q = questions[fcIndex];
            document.getElementById('fc-number').innerText = (currentLanguage === 'hi' ? 'प्रश्न ' : 'Question ') + (fcIndex + 1) + ' / ' + questions.length;
            document.getElementById('fc-question').innerText = q.q[currentLanguage];
            document.getElementById('fc-show-ans-btn').classList.remove('hidden');
            document.getElementById('fc-answer-box').classList.add('hidden');
            const correctOpt = q.options[currentLanguage][q.correct] !== undefined ? q.options[currentLanguage][q.correct] : "उत्तर उपलब्ध नहीं";
            document.getElementById('fc-answer-text').innerText = correctOpt;
            const fcExpl = document.getElementById('fc-explanation-text');
            if(q.explanation[currentLanguage]) { fcExpl.innerHTML = `<span class="font-bold text-blue-800">व्याख्या:</span> ${q.explanation[currentLanguage]}`; fcExpl.classList.remove('hidden'); }
            else { fcExpl.classList.add('hidden'); }
        }
        function showFcAnswer() { document.getElementById('fc-show-ans-btn').classList.add('hidden'); document.getElementById('fc-answer-box').classList.remove('hidden'); }
        function nextFc() { if(fcIndex < questions.length - 1) { fcIndex++; renderFc(); } }
        function prevFc() { if(fcIndex > 0) { fcIndex--; renderFc(); } }
        function toggleAutoNext() {}
        function setLanguage(lang){
            currentLanguage=lang==='en'?'en':'hi';
            document.documentElement.lang = currentLanguage;
            const selector=document.getElementById('language-select');
            if(selector)selector.value=currentLanguage;
            renderQuestion();renderPalette();
            const number=document.getElementById('question-number');
            if(number)number.innerText=(currentLanguage==='hi'?'प्रश्न ':'Question ')+(currentIndex+1)+' / '+questions.length;
            const prev=document.getElementById('prev-btn');
            const next=document.getElementById('next-btn');
            const submit=document.getElementById('submit-btn');
            if(prev)prev.innerHTML='<i class="fas fa-chevron-left mr-1"></i> '+(currentLanguage==='hi'?'पिछला':'Previous');
            if(next)next.innerHTML=(currentLanguage==='hi'?'अगला':'Next')+' <i class="fas fa-chevron-right ml-1"></i>';
            if(submit)submit.textContent=currentLanguage==='hi'?'सबमिट':'Submit';
        }
        window.setLanguage=setLanguage;

        let _quizInitialized = false;
        function safeInitQuiz() {
            if (_quizInitialized) return;
            _quizInitialized = true;
            initQuiz();
        }
        window.safeInitQuiz = safeInitQuiz;
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', safeInitQuiz);
        } else {
            safeInitQuiz();
        }

