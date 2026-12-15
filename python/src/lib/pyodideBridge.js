
export function initPyodide() {
    console.log("Pyodide initialized");
    return Promise.resolve();
}

export function runPython(code) {
    console.log("Running Python:", code);
    return code;
}
