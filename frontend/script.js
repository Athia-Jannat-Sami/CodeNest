document.addEventListener("DOMContentLoaded", function () {

    console.log("CodeNest Online Compiler is ready!");

    // Smooth scrolling
    const navLinks = document.querySelectorAll(
        '.nav-links a, .start-btn'
    );

    navLinks.forEach(function (link) {
        link.addEventListener("click", function (event) {

            const targetId = link.getAttribute("href");

            if (targetId && targetId.startsWith("#") && targetId.length > 1) {
                const targetSection = document.querySelector(targetId);

                if (targetSection) {
                    event.preventDefault();

                    targetSection.scrollIntoView({
                        behavior: "smooth"
                    });
                }
            }
        });
    });

    // Compiler elements
    const language = document.getElementById("language");
    // Change editor mode based on selected language
    language.addEventListener("change", function () {

        const selectedLanguage = language.value;

        if (selectedLanguage === "c") {
            editor.setOption("mode", "text/x-csrc");
        }

        else if (selectedLanguage === "cpp") {
            editor.setOption("mode", "text/x-c++src");
        }

        else if (selectedLanguage === "java") {
            editor.setOption("mode", "text/x-java");
        }

    });
    const code = document.getElementById("code");
    // Initialize CodeMirror Editor
    const editor = CodeMirror.fromTextArea(code, {
        lineNumbers: true,
        mode: "text/x-csrc",
        theme: "dracula",
        autoCloseBrackets: true,
        matchBrackets: true,
        indentUnit: 4,
        lineWrapping: true
    });
    const input = document.getElementById("input");
    const runBtn = document.getElementById("runBtn");
    const clearBtn = document.getElementById("clearBtn");
    const resetBtn = document.getElementById("resetBtn");
    const copyBtn = document.getElementById("copyBtn");
    const downloadBtn = document.getElementById("downloadBtn");

    // Compilation History Elements
    const historyList = document.getElementById("historyList");
    const clearHistoryBtn = document.getElementById("clearHistoryBtn");

    let compilationHistory = JSON.parse(
        localStorage.getItem("compilationHistory")
    ) || [];

    
    function displayHistory() {

        historyList.innerHTML = "";

        if (compilationHistory.length === 0) {
            historyList.textContent = "No compilation history yet.";
            return;
        }

        [...compilationHistory].reverse().forEach(function (item, index) {

            const historyItem = document.createElement("div");
            historyItem.className = "history-item";

            const details = [
                "Run: " + (index + 1),
                "Language: " + item.language,
                "Status: " + item.status,
                "Date & Time: " + item.dateTime,
                "Output: " + item.output
            ];

            details.forEach(function (detail) {
                const paragraph = document.createElement("p");
                paragraph.textContent = detail;
                historyItem.appendChild(paragraph);
            });

            // Delete Button
            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.className = "delete-history-btn";

            deleteButton.addEventListener("click", function () {

                compilationHistory.splice(
                    compilationHistory.length - 1 - index,
                    1
                );

                localStorage.setItem(
                    "compilationHistory",
                    JSON.stringify(compilationHistory)
                );

                displayHistory();

            });

            historyItem.appendChild(deleteButton);
            // Add the record to the history section
            historyList.appendChild(historyItem);

        });
        
       
    }

    // Clear Compilation History
    clearHistoryBtn.addEventListener("click", function () {

        compilationHistory = [];

        localStorage.removeItem("compilationHistory");

        displayHistory();

    });

    // Display saved history when page loads
    displayHistory();
    
    const output = document.getElementById("output");

    // Run Code button
    runBtn.addEventListener("click", async function () {

        const selectedLanguage = language.value;
        const sourceCode = editor.getValue();
        const customInput = input.value;

        // Validate source code
        if (!sourceCode.trim()) {
           output.textContent = "⚠️ Please write some code first!";
           return;
        }

        // Validate language
        if (!["c", "cpp", "java"].includes(selectedLanguage)) {
           output.textContent = "⚠️ Please select a valid programming language!";
           return;
        }

        // Validate code length
        if (sourceCode.length > 20000) {
            output.textContent = "⚠️ Code is too long! Maximum 20,000 characters allowed.";
            return;
        }

        runBtn.disabled = true;

        runBtn.innerHTML = `
            <span class="loading-spinner"></span>
            Compiling...
        `;

        output.textContent = "Please wait. Your code is compiling...";

        try {

            const response = await fetch("/api/compile", {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    language: selectedLanguage,
                    code: sourceCode,
                    input: customInput
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Compilation failed!");
            }
            // Remove previous output styles
            output.classList.remove(
               "output-success",
               "output-compilation-error",
               "output-runtime-error"
            );

            // Apply output style based on compilation status
            if (result.status === "Accepted") {
               output.classList.add("output-success");
            }
            else if (result.status.includes("Compilation Error")) {
               output.classList.add("output-compilation-error");
            }
            else if (result.status.includes("Runtime Error")) {
               output.classList.add("output-runtime-error");
            }

            

            let resultText = "";

            if (result.status === "Accepted") {
                resultText += "✅ Compilation Successful!\n\n";
            } else {
                resultText += "❌ " + result.status + "\n\n";
            }

            if (result.output) {
               resultText += "Output:\n" + result.output;
            }

            if (result.error) {
               resultText += "\n\nErrors:\n" + result.error;
            }

            if (!result.output && !result.error) {
                resultText += "No output produced.";
            }

            if (result.time !== null && result.time !== undefined) {
                resultText += "\n\nExecution Time: " + result.time + " seconds";
            }

            if (result.memory !== null && result.memory !== undefined) {
                resultText += "\nMemory: " + result.memory + " KB";
            }

            output.textContent = resultText;
            
            // Save Compilation History
            
            compilationHistory.push({
                language: selectedLanguage.toUpperCase(),
                status: result.status,
                output: result.output || result.error || "No output",
                dateTime: new Date().toLocaleString()
            });



            // Keep only the latest 10 records
            if (compilationHistory.length > 10) {
                compilationHistory.shift();
            }

            // Save updated history in LocalStorage
            localStorage.setItem(
                "compilationHistory",
                JSON.stringify(compilationHistory)
            );

            // Display History
            displayHistory();


        } catch (error) {

            output.textContent = "Error: " + error.message;

        } finally {

            runBtn.disabled = false;
            runBtn.textContent = "Run Code";

        }

    });

    // Clear Code Button
    clearBtn.addEventListener("click", function () {
       editor.setValue("");
    });

    // Reset Button
    resetBtn.addEventListener("click", function () {
        editor.setValue("");
        input.value = "";
        output.textContent = "Your output will appear here...";
    });
    // Copy Code Button
    copyBtn.addEventListener("click", async function () {

        const sourceCode = editor.getValue();

        if (!sourceCode.trim()) {
            output.textContent = "No code available to copy!";
            return;
        }

        try {
            await navigator.clipboard.writeText(sourceCode);

            output.textContent = "Code copied successfully!";

        } catch (error) {
            output.textContent = "Unable to copy code!";
        }

    });
    
    // Download Code Button
    downloadBtn.addEventListener("click", function () {

        const sourceCode = editor.getValue();
        const selectedLanguage = language.value;

        if (!sourceCode.trim()) {
            output.textContent = "No code available to download!";
            return;
        }

        const extensions = {
            c: "c",
            cpp: "cpp",
            java: "java"
        };

        const fileName = "CodeNest." + extensions[selectedLanguage];

        const blob = new Blob([sourceCode], {
            type: "text/plain"
        });

        const link = document.createElement("a");

        link.href = URL.createObjectURL(blob);
        link.download = fileName;

        link.click();

        URL.revokeObjectURL(link.href);

        output.textContent = fileName + " downloaded successfully!";

    });


});
