#include "RPN.hpp"
#include <iostream>
#include <sstream>
#include <cstdlib>

RPN::RPN() {}

RPN::RPN(const RPN& other) {
    this->stack = other.stack;
}

RPN& RPN::operator=(const RPN& other) {
    if (this != &other) {
        this->stack = other.stack;
    }
    return *this;
}

RPN::~RPN() {}

bool RPN::isOperator(const std::string& token) const {
    return token == "+" || token == "-" || token == "*" || token == "/";
}

void RPN::performOperation(const std::string& token) {
    if (stack.size() < 2) {
        throw std::runtime_error("Error: insufficient operands for operation.");
    }

    int b = stack.top(); stack.pop();
    int a = stack.top(); stack.pop();

    if (token == "+") stack.push(a + b);
    else if (token == "-") stack.push(a - b);
    else if (token == "*") stack.push(a * b);
    else if (token == "/") {
        if (b == 0) throw std::runtime_error("Error: division by zero.");
        stack.push(a / b);
    }
}

void RPN::evaluate(const std::string& expression) {
    std::istringstream iss(expression);
    std::string token;

    while (iss >> token) {
        if (isOperator(token)) {
            performOperation(token);
        } else {
            char* endptr;
            int value = std::strtol(token.c_str(), &endptr, 10);
            if (*endptr != '\0') {
                throw std::runtime_error("Error: invalid token '" + token + "'.");
            }
            stack.push(value);
        }
    }

    if (stack.size() != 1) {
        throw std::runtime_error("Error: invalid expression.");
    }

    std::cout << stack.top() << std::endl;
}