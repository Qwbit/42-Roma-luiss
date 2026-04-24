#include <iostream>
#include "Array.hpp"

int main() {
    Array<int> intArray(5); 
    
    for (unsigned int i = 0; i < intArray.size(); i++) {
        intArray[i] = i * 10;
    }

    std::cout << "intArray: ";
    for (unsigned int i = 0; i < intArray.size(); i++) {
        std::cout << intArray[i] << " ";
    }
    std::cout << std::endl;

    Array<std::string> strArray(3); 
    strArray[0] = "Hello";
    strArray[1] = "World";
    strArray[2] = "C++";

    std::cout << "strArray: ";
    for (unsigned int i = 0; i < strArray.size(); i++) {
        std::cout << strArray[i] << " ";
    }
    std::cout << std::endl;

    Array<int> intArrayCopy = intArray; 
    Array<int> intArrayAssigned;
    intArrayAssigned = intArray; 

    intArray[0] = 100;

    std::cout << "Original intArray: ";
    for (unsigned int i = 0; i < intArray.size(); i++) {
        std::cout << intArray[i] << " ";
    }
    std::cout << std::endl;

    std::cout << "Copied intArray: ";
    for (unsigned int i = 0; i < intArrayCopy.size(); i++) {
        std::cout << intArrayCopy[i] << " ";
    }
    std::cout << std::endl;

    try {
        std::cout << "Trying to access out of bounds: " << intArray[10] << std::endl;
    } catch (const std::exception& e) {
        std::cerr << "Exception: " << e.what() << std::endl;
    }

    return 0;
}