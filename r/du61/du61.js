(() => {
    const token = window.location.hash.slice(1);
    const status = document.getElementById("du61-status");
    const open = document.getElementById("du61-open");
    if (!/^[A-Za-z0-9_-]{1,3500}$/.test(token)) {
        status.textContent = "Ссылка неполная или повреждена. Попросите отправителя переслать её целиком.";
        return;
    }
    // Fragment stays on the device. Do not fetch it or include it in any web URL.
    open.href = "locodriver://share/du61#" + token;
    open.hidden = false;
    status.textContent = "Откройте ссылку в актуальном «Машинисте» на Android. В «Моих ДУ-61» можно просмотреть выписку, сохранить подходящие предупреждения или закрыть список без изменений. Они не включатся автоматически.";
})();
