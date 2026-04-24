#include "Bureaucrat.hpp"
#include <iostream>
#include <string>

int main() {
    std::string name;
    int grade;
    
    std::cout << "Inserisci il nome del Bureaucrat: ";
    std::getline(std::cin, name);
    std::cout << "Inserisci il grado del Bureaucrat (1-150): ";
    std::cin >> grade;
    
    try {
        Bureaucrat b(name, grade);
        std::cout << "Bureaucrat creato: " << b << std::endl;
        
        char scelta;
        std::cout << "Vuoi incrementare il grado? (s/n): ";
        std::cin >> scelta;
        if (scelta == 's' || scelta == 'S') {
            b.incrementGrade();
            std::cout << "Bureaucrat dopo incremento: " << b << std::endl;
        }
        
        std::cout << "Vuoi decrementare il grado? (s/n): ";
        std::cin >> scelta;
        if (scelta == 's' || scelta == 'S') {
            b.decrementGrade();
            std::cout << "Bureaucrat dopo decremento: " << b << std::endl;
        }
    } 
    catch (std::exception& e) {
        std::cout << "Eccezione: " << e.what() << std::endl;
    }
    
    return 0;
}
