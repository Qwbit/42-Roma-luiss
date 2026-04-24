#ifndef SCALARCONVERTER_HPP
#define SCALARCONVERTER_HPP

#include <string>

class ScalarConverter {
private:
    ScalarConverter(); 
    ~ScalarConverter(); 
    ScalarConverter(const ScalarConverter& other); 
    ScalarConverter& operator=(const ScalarConverter& other); 

    static void convertChar(char c);
    static void convertInt(const std::string& literal);
    static void convertFloat(const std::string& literal);
    static void convertFloatSpecial(const std::string& literal);
    static void convertDoubleSpecial(const std::string& literal);

public:
    static void convert(const std::string& literal);
};

#endif 