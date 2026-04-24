#include "ScalarConverter.hpp"
#include <iostream>
#include <cstdlib>
#include <climits>
#include <cfloat>
#include <cmath>


ScalarConverter::ScalarConverter() {}
ScalarConverter::~ScalarConverter() {}
ScalarConverter::ScalarConverter(const ScalarConverter& other) { (void)other; }
ScalarConverter& ScalarConverter::operator=(const ScalarConverter& other) { (void)other; return *this; }


void ScalarConverter::convertChar(char c) {
    std::cout << "char: '" << c << "'" << std::endl;
    std::cout << "int: " << static_cast<int>(c) << std::endl;
    std::cout << "float: " << static_cast<float>(c) << "f" << std::endl;
    std::cout << "double: " << static_cast<double>(c) << std::endl;
}

void ScalarConverter::convertInt(const std::string& literal) {
    int i = atoi(literal.c_str());
    if (i < CHAR_MIN || i > CHAR_MAX) {
        std::cout << "char: impossible" << std::endl;
    } else if (i < 32 || i > 126) {
        std::cout << "char: Non displayable" << std::endl;
    } else {
        std::cout << "char: '" << static_cast<char>(i) << "'" << std::endl;
    }
    std::cout << "int: " << i << std::endl;
    std::cout << "float: " << static_cast<float>(i) << "f" << std::endl;
    std::cout << "double: " << static_cast<double>(i) << std::endl;
}

void ScalarConverter::convertFloat(const std::string& literal) {
    float f = static_cast<float>(atof(literal.c_str()));
    if (f < CHAR_MIN || f > CHAR_MAX || std::isnan(f) || std::isinf(f)) {
        std::cout << "char: impossible" << std::endl;
    } else if (f < 32 || f > 126) {
        std::cout << "char: Non displayable" << std::endl;
    } else {
        std::cout << "char: '" << static_cast<char>(f) << "'" << std::endl;
    }
    if (std::isnan(f) || std::isinf(f) || f > INT_MAX || f < INT_MIN) {
        std::cout << "int: impossible" << std::endl;
    } else {
        std::cout << "int: " << static_cast<int>(f) << std::endl;
    }
    std::cout << "float: " << f << "f" << std::endl;
    std::cout << "double: " << static_cast<double>(f) << std::endl;
}

void ScalarConverter::convertFloatSpecial(const std::string& literal) {
    std::cout << "char: impossible" << std::endl;
    std::cout << "int: impossible" << std::endl;
    std::cout << "float: " << literal << std::endl;
    std::cout << "double: " << literal.substr(0, literal.length() - 1) << std::endl;
}

void ScalarConverter::convertDoubleSpecial(const std::string& literal) {
    std::cout << "char: impossible" << std::endl;
    std::cout << "int: impossible" << std::endl;
    std::cout << "float: " << literal << "f" << std::endl;
    std::cout << "double: " << literal << std::endl;
}


void ScalarConverter::convert(const std::string& literal) {
    if (literal.length() == 1 && !isdigit(literal[0])) {
        convertChar(literal[0]);
    } else if (literal.find('.') != std::string::npos || literal.find('f') != std::string::npos) {
        if (literal == "-inff" || literal == "+inff" || literal == "nanf") {
            convertFloatSpecial(literal);
        } else {
            convertFloat(literal);
        }
    } else if (literal == "-inf" || literal == "+inf" || literal == "nan") {
        convertDoubleSpecial(literal);
    } else {
        convertInt(literal);
    }
}