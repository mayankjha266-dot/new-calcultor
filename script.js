// =========================
// GET HTML ELEMENTS
// =========================

var display = document.getElementById("display");
var message = document.getElementById("message");
var modeButton = document.getElementById("mode");
var historyList = document.getElementById("history-list");
var clearHistoryButton = document.getElementById("clear-history");

var angleMode = "DEG";
var lastAnswer = 0;
var memoryValue = 0;

// =========================
// BUTTON CLICK EVENTS
// =========================

var buttons = document.querySelectorAll(".buttons button");

buttons.forEach(function (button) {
    button.addEventListener("click", function () {
        var value = button.getAttribute("data-value");
        var action = button.getAttribute("data-action");

        if (action === "clear") {
            clearDisplay();
        } else if (action === "delete") {
            display.value = display.value.slice(0, -1);
            message.textContent = "Ready to calculate";
        } else if (action === "calculate") {
            calculateResult();
        } else if (value !== null) {
            if (value === "Ans") {
                display.value += String(lastAnswer);
            } else {
                display.value += value;
            }
            message.textContent = "Expression entered";
        }
    });
});

// =========================
// MEMORY & COPY CONTROLS
// =========================

var memoryButtons = document.querySelectorAll(".memory-controls button");

memoryButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        var action = button.getAttribute("data-action");
        var currentVal = Number(display.value) || 0;

        if (action === "memory-clear") {
            memoryValue = 0;
            message.textContent = "Memory cleared";
        } else if (action === "memory-recall") {
            display.value += String(memoryValue);
            message.textContent = "Memory recalled (" + memoryValue + ")";
        } else if (action === "memory-add") {
            memoryValue += currentVal;
            message.textContent = "Added to memory (" + memoryValue + ")";
        } else if (action === "memory-subtract") {
            memoryValue -= currentVal;
            message.textContent = "Subtracted from memory (" + memoryValue + ")";
        } else if (action === "copy-result") {
            if (display.value !== "") {
                navigator.clipboard.writeText(display.value);
                message.textContent = "Copied to clipboard";
            }
        }
    });
});

// =========================
// CLEAR DISPLAY & MODE
// =========================

function clearDisplay() {
    display.value = "";
    message.textContent = "Display cleared";
}

modeButton.addEventListener("click", function () {
    angleMode = angleMode === "DEG" ? "RAD" : "DEG";
    modeButton.textContent = angleMode;
});

// =========================
// TOKENIZE EXPRESSION
// =========================

function tokenize(expression) {
    var pattern = /\d*\.?\d+(?:e[+-]?\d+)?|[a-zA-Z]+|[+\-*/%^()!,]/g;
    var tokens = expression.match(pattern);

    if (tokens === null || tokens.join("") !== expression.replace(/\s/g, "")) {
        throw new Error("Invalid expression");
    }

    return tokens;
}

// =========================
// PARSER VARIABLES & HELPERS
// =========================

var tokens;
var position;

function currentToken() {
    return tokens[position];
}

function matchToken(value) {
    if (currentToken() === value) {
        position++;
        return true;
    }
    return false;
}

function factorialCalc(n) {
    if (n < 0 || !Number.isInteger(n) || n > 170) {
        throw new Error("Invalid factorial");
    }
    var res = 1;
    for (var i = 2; i <= n; i++) {
        res *= i;
    }
    return res;
}

// =========================
// PARSING HIERARCHY
// =========================

function parseExpression() {
    var result = parseTerm();

    while (currentToken() === "+" || currentToken() === "-") {
        var operator = tokens[position++];
        var nextValue = parseTerm();
        result = operator === "+" ? result + nextValue : result - nextValue;
    }

    return result;
}

function parseTerm() {
    var result = parseUnary();

    while (currentToken() === "*" || currentToken() === "/") {
        var operator = tokens[position++];
        var nextValue = parseUnary();

        if (operator === "*") {
            result *= nextValue;
        } else {
            if (nextValue === 0) throw new Error("Cannot divide by zero");
            result /= nextValue;
        }
    }

    return result;
}

function parseUnary() {
    if (matchToken("+")) return parseUnary();
    if (matchToken("-")) return -parseUnary();
    return parsePower();
}

function parsePower() {
    var result = parsePostfix();
    if (matchToken("^")) {
        result = Math.pow(result, parseUnary());
    }
    return result;
}

function parsePostfix() {
    var result = parsePrimary();

    while (true) {
        if (matchToken("%")) {
            result = result / 100;
        } else if (matchToken("!")) {
            result = factorialCalc(result);
        } else {
            break;
        }
    }

    return result;
}

function parsePrimary() {
    var token = currentToken();
    if (token === undefined) throw new Error("Incomplete expression");

    // Brackets
    if (matchToken("(")) {
        var result = parseExpression();
        if (!matchToken(")")) throw new Error("Missing closing bracket");
        return result;
    }

    // Numbers
    if (/^\d*\.?\d+(?:e[+-]?\d+)?$/i.test(token)) {
        position++;
        return Number(token);
    }

    // Constants
    if (token === "pi") {
        position++;
        return Math.PI;
    }
    if (token === "e") {
        position++;
        return Math.E;
    }

    // Two-argument functions: root(n, x), nCr(n, r), nPr(n, r)
    var twoArgFunctions = ["root", "nCr", "nPr"];
    if (twoArgFunctions.indexOf(token) !== -1) {
        position++;
        if (!matchToken("(")) throw new Error("Opening bracket required");
        var firstVal = parseExpression();
        if (!matchToken(",")) throw new Error("Use comma: " + token + "(a, b)");
        var secondVal = parseExpression();
        if (!matchToken(")")) throw new Error("Closing bracket required");

        if (token === "root") {
            if (firstVal === 0) throw new Error("Root degree cannot be zero");
            return Math.pow(secondVal, 1 / firstVal);
        }
        if (token === "nCr") {
            if (secondVal > firstVal || firstVal < 0 || secondVal < 0) throw new Error("Invalid nCr");
            return factorialCalc(firstVal) / (factorialCalc(secondVal) * factorialCalc(firstVal - secondVal));
        }
        if (token === "nPr") {
            if (secondVal > firstVal || firstVal < 0 || secondVal < 0) throw new Error("Invalid nPr");
            return factorialCalc(firstVal) / factorialCalc(firstVal - secondVal);
        }
    }

    // Single-argument functions
    var functions = [
        "sin", "cos", "tan", "cot", "sec", "cosec",
        "asin", "acos", "atan",
        "sinh", "cosh", "tanh",
        "sqrt", "cbrt", "log", "ln"
    ];

    if (functions.indexOf(token) !== -1) {
        position++;
        if (!matchToken("(")) throw new Error("Opening bracket required");
        var value = parseExpression();
        if (!matchToken(")")) throw new Error("Closing bracket required");

        // Standard Trig
        if (["sin", "cos", "tan", "cot", "sec", "cosec"].indexOf(token) !== -1) {
            var rad = angleMode === "DEG" ? (value * Math.PI) / 180 : value;
            var sinValue = Math.sin(rad);
            var cosValue = Math.cos(rad);

            if (token === "sin") return sinValue;
            if (token === "cos") return cosValue;
            if (token === "tan") {
                if (Math.abs(cosValue) < 1e-12) throw new Error("Tan is undefined");
                return sinValue / cosValue;
            }
            if (token === "cot") {
                if (Math.abs(sinValue) < 1e-12) throw new Error("Cot is undefined");
                return cosValue / sinValue;
            }
            if (token === "sec") {
                if (Math.abs(cosValue) < 1e-12) throw new Error("Sec is undefined");
                return 1 / cosValue;
            }
            if (token === "cosec") {
                if (Math.abs(sinValue) < 1e-12) throw new Error("Cosec is undefined");
                return 1 / sinValue;
            }
        }

        // Inverse Trig
        if (token === "asin" || token === "acos" || token === "atan") {
            if ((token === "asin" || token === "acos") && (value < -1 || value > 1)) {
                throw new Error("Input must be between -1 and 1");
            }
            var invRad = token === "asin" ? Math.asin(value) :
                         token === "acos" ? Math.acos(value) : Math.atan(value);
            return angleMode === "DEG" ? (invRad * 180) / Math.PI : invRad;
        }

        // Hyperbolic
        if (token === "sinh") return Math.sinh(value);
        if (token === "cosh") return Math.cosh(value);
        if (token === "tanh") return Math.tanh(value);

        // Roots & Logs
        if (token === "sqrt") {
            if (value < 0) throw new Error("Invalid square root");
            return Math.sqrt(value);
        }
        if (token === "cbrt") return Math.cbrt(value);
        if (token === "log") {
            if (value <= 0) throw new Error("Invalid logarithm");
            return Math.log10(value);
        }
        if (token === "ln") {
            if (value <= 0) throw new Error("Invalid logarithm");
            return Math.log(value);
        }
    }

    throw new Error("Unknown token: " + token);
}

// =========================
// CALCULATE & HISTORY
// =========================

function calculateResult() {
    var expression = display.value.trim();
    if (expression === "") return;

    try {
        tokens = tokenize(expression);
        position = 0;
        var result = parseExpression();

        if (position < tokens.length) {
            throw new Error("Unexpected token");
        }

        var formattedResult = Number(result.toPrecision(12));
        lastAnswer = formattedResult;
        display.value = String(formattedResult);
        message.textContent = "Calculated successfully";

        addHistory(expression, formattedResult);
    } catch (error) {
        message.textContent = error.message;
    }
}

function addHistory(expression, result) {
    if (historyList.children.length === 1 &&
        historyList.firstElementChild.textContent === "No calculations yet") {
        historyList.innerHTML = "";
    }

    var item = document.createElement("li");
    item.textContent = expression + " = " + result;
    item.title = "Click to reuse this result";
    item.addEventListener("click", function () {
        display.value = String(result);
        lastAnswer = Number(result);
        message.textContent = "History result loaded";
    });

    historyList.prepend(item);
}

if (clearHistoryButton) {
    clearHistoryButton.addEventListener("click", function () {
        historyList.innerHTML = "<li>No calculations yet</li>";
        message.textContent = "History cleared";
    });
}

// =========================
// QUADRATIC EQUATION SOLVER
// =========================

var solveBtn = document.getElementById("solve-equation");

if (solveBtn) {
    solveBtn.addEventListener("click", function () {
        var a = parseFloat(document.getElementById("coefficient-a").value);
        var b = parseFloat(document.getElementById("coefficient-b").value);
        var c = parseFloat(document.getElementById("coefficient-c").value);
        var solverResult = document.getElementById("solver-result");

        if (isNaN(a) || isNaN(b) || isNaN(c)) {
            solverResult.textContent = "Please enter valid numbers for a, b, and c.";
            return;
        }
        if (a === 0) {
            solverResult.textContent = "Coefficient 'a' cannot be 0.";
            return;
        }

        var discriminant = b * b - 4 * a * c;

        if (discriminant > 0) {
            var x1 = (-b + Math.sqrt(discriminant)) / (2 * a);
            var x2 = (-b - Math.sqrt(discriminant)) / (2 * a);
            solverResult.textContent = "Roots: x1 = " + Number(x1.toFixed(4)) + ", x2 = " + Number(x2.toFixed(4));
        } else if (discriminant === 0) {
            var x = -b / (2 * a);
            solverResult.textContent = "One real root: x = " + Number(x.toFixed(4));
        } else {
            var real = (-b / (2 * a)).toFixed(4);
            var imag = (Math.sqrt(-discriminant) / (2 * a)).toFixed(4);
            solverResult.textContent = "Complex roots: " + real + " +/- " + imag + "i";
        }
    });
}

